"""Background loop that processes each closed candle."""

import threading
import time
import tkinter as tk
from datetime import datetime

from mt5_bot import __version__
from mt5_bot.dependencies import MATPLOTLIB_AVAILABLE, mt5, pd
from mt5_bot.settings import (
    BARS_TO_FETCH,
    CANDLE_CHECK_SLEEP_SECONDS,
    CHART_DISPLAY_BARS,
    MIN_BARS_REQUIRED,
)
from mt5_bot.trading.connection import account_may_trade

CANDLE_CLOSE_WINDOW_SECONDS = 10  # how long after a 5-minute mark to look for the new candle
PHASE_SUMMARY_SECONDS = 60
MT5_IPC_ERROR = -10001


class MonitorMixin:
    """Watches the clock and processes every symbol when a candle closes."""

    def start_monitoring(self):
        """Start the advanced monitoring process"""
        if not self.mt5_connected:
            self.terminal_log("[X] Cannot start monitoring: Not connected to MT5", "ERROR")
            return

        if self.monitoring_active:
            return

        if not account_may_trade(mt5.account_info()):
            self.terminal_log(
                "[X] Cannot start monitoring: this is not a demo account. Log in to a demo account in MetaTrader 5.",
                "ERROR",
                critical=True,
            )
            self.status_label.config(text="Not started: log in to a DEMO account")
            return

        # PERSISTENCE: Try to load previous state
        self.load_strategy_state()

        self.first_candle_seen.clear()
        self.monitoring_active = True
        self.stop_event.clear()

        # Update GUI
        self.start_button.config(state=tk.DISABLED)
        self.stop_button.config(state=tk.NORMAL)
        self.status_label.config(text="Advanced Monitoring Active")

        # Start monitoring thread
        self.monitor_thread = threading.Thread(target=self.advanced_monitoring_loop, daemon=True)
        self.monitor_thread.start()

        # Startup Summary
        self.terminal_log("=" * 70, "SUCCESS", critical=True)
        self.terminal_log(
            f" MT5 TRADING BOT v{__version__} - SUNRISE OGLE STRATEGY ACTIVATED", "SUCCESS", critical=True
        )
        self.terminal_log("=" * 70, "SUCCESS", critical=True)
        self.terminal_log(f" Monitored Pairs: {', '.join(self.strategy_states.keys())}", "INFO", critical=True)
        self.terminal_log(" Timeframe: 5-Minute (M5)", "INFO", critical=True)
        self.terminal_log(
            " Strategy: 4-Phase State Machine (SCANNING -> ARMED -> PULLBACK -> WINDOW -> ENTRY)", "INFO", critical=True
        )
        self.terminal_log("", "INFO", critical=True)
        self.terminal_log(" Tracking:", "INFO", critical=True)
        self.terminal_log("   [OK] EMA crossover detection (Confirm vs Fast/Medium/Slow)", "INFO", critical=True)
        self.terminal_log("   [OK] State transitions (ARMED_LONG/SHORT)", "INFO", critical=True)
        self.terminal_log("   [OK] Pullback validation (bearish/bullish candles)", "INFO", critical=True)
        self.terminal_log("   [OK] Breakout window monitoring", "INFO", critical=True)
        self.terminal_log("   [OK] Global invalidation (counter-trend crossovers)", "INFO", critical=True)
        self.terminal_log("", "INFO", critical=True)
        self.terminal_log(" Note: Only key events shown. Full log in terminal_log.txt", "INFO", critical=True)
        self.terminal_log(" Hourly summary will be displayed every 60 minutes", "INFO", critical=True)
        self.terminal_log("=" * 70, "SUCCESS", critical=True)

    def stop_monitoring(self):
        """Stop the monitoring process"""
        self.monitoring_active = False
        self.stop_event.set()

        # PERSISTENCE: Save state on stop
        self.save_strategy_state()

        # Update GUI
        self.start_button.config(state=tk.NORMAL)
        self.stop_button.config(state=tk.DISABLED)
        self.status_label.config(text="Monitoring Stopped")

        self.terminal_log(" Monitoring stopped", "NORMAL")

    def advanced_monitoring_loop(self):
        """Process all symbols once after each 5-minute candle closes.

        Runs in a background thread until monitoring is stopped.
        """
        last_summary = time.time()
        last_processed = {}  # symbol -> minute it was last processed
        last_announced = None

        while self.monitoring_active and not self.stop_event.is_set():
            try:
                now = datetime.now()
                if now.minute % 5 == 0 and now.second <= CANDLE_CLOSE_WINDOW_SECONDS:
                    minute = now.strftime("%Y-%m-%d %H:%M")
                    if minute != last_announced:
                        self.terminal_log(
                            f" CANDLE CLOSE DETECTED - Checking all symbols at {now.strftime('%H:%M:%S')}",
                            "INFO",
                            critical=True,
                        )
                        last_announced = minute

                    pending = [s for s in self.strategy_states if last_processed.get(s) != minute]
                    for symbol in pending:
                        self.monitor_strategy_phase(symbol)
                        last_processed[symbol] = minute
                    if pending:
                        self.save_strategy_state()
                        self.root.after(0, self.update_strategy_displays)

                if time.time() - last_summary >= PHASE_SUMMARY_SECONDS:
                    self.log_phase_summary()
                    last_summary = time.time()
            except Exception as e:
                self.terminal_log(f"[X] Monitoring error: {e}", "ERROR")
            # Unlike time.sleep(), this returns at once when monitoring stops
            self.stop_event.wait(CANDLE_CHECK_SLEEP_SECONDS)

    def monitor_strategy_phase(self, symbol):
        """Download the latest candles for one symbol and advance its strategy."""
        try:
            if not mt5 or pd is None or not self._config_is_usable(symbol):
                return
            state = self.strategy_states[symbol]
            if state.get("entry_state") == "WINDOW_OPEN" and self._monitor_open_window(symbol, state):
                return
            self._monitor_full(symbol, state)
        except Exception as e:
            self.terminal_log(f"[X] {symbol} monitoring error: {e}", "ERROR")

    def _config_is_usable(self, symbol):
        """Return True if the symbol may trade, retrying a failed config when due."""
        config = self.strategy_configs.get(symbol, {})
        if config.get("_config_valid") is not False and "error" not in config:
            return True

        if self.check_config_retry_needed(symbol):
            self.retry_load_config(symbol)
            return self.strategy_configs.get(symbol, {}).get("_config_valid") is True

        error_info = self.config_errors.get(symbol, {})
        if not error_info.get("error_logged", False):
            missing = config.get("_missing_params", error_info.get("missing_params", ["unknown"]))
            self.terminal_log(f"[T] {symbol}: Trading PAUSED - Missing params: {missing}", "WARNING")
            if error_info:
                error_info["error_logged"] = True
        return False

    def _fetch_rates(self, symbol, count):
        """Download recent 5-minute candles, reconnecting once if the link dropped."""
        rates = mt5.copy_rates_from_pos(symbol, mt5.TIMEFRAME_M5, 0, count)
        if rates is None:
            code, message = mt5.last_error()
            if code == MT5_IPC_ERROR or "IPC send failed" in str(message):
                self.terminal_log(f" {symbol}: IPC Error detected - Attempting reconnect...", "WARNING", critical=True)
                if self.attempt_reconnect():
                    rates = mt5.copy_rates_from_pos(symbol, mt5.TIMEFRAME_M5, 0, count)
        return rates

    def _monitor_open_window(self, symbol, state):
        """Check for a breakout using the indicators saved when the window opened.

        Returns False if there are none (after a restart), so the caller does a
        full update instead.
        """
        self.terminal_log(
            f" {symbol}: FAST PATH (WINDOW_OPEN) | Bar: {state.get('current_bar', 'N/A')} | "
            f"Window: {state.get('window_bar_start', 'N/A')}-{state.get('window_expiry_bar', 'N/A')}",
            "DEBUG",
            critical=True,
        )
        rates = self._fetch_rates(symbol, CHART_DISPLAY_BARS + 1)
        if rates is None or len(rates) < 2:
            self.terminal_log(f"[X] {symbol}: Fast path failed - no data from MT5", "ERROR", critical=True)
            return True

        df = _closed_candles(rates)
        indicators = state.get("indicators", {})
        if not indicators:
            self.terminal_log(
                f" {symbol}: No cached indicators in WINDOW_OPEN, doing full fetch", "WARNING", critical=True
            )
            return False

        phase = self.determine_strategy_phase(symbol, df, indicators)
        indicators["current_price"] = float(df["close"].iloc[-1])
        self._store_results(symbol, state, df, indicators)
        if MATPLOTLIB_AVAILABLE and self.chart_symbol_var.get() == symbol:
            self.root.after(0, self.refresh_chart)
        self.terminal_log(f"[OK] {symbol}: Fast path completed successfully | Phase: {phase}", "DEBUG", critical=True)
        return True

    def _monitor_full(self, symbol, state):
        """Recalculate every indicator, then advance the strategy."""
        rates = self._fetch_rates(symbol, BARS_TO_FETCH)
        if rates is None:
            self.terminal_log(
                f" No chart data available for {symbol} - MT5 Error: {mt5.last_error()}", "ERROR", critical=True
            )
            return
        if len(rates) < MIN_BARS_REQUIRED:
            self.terminal_log(
                f" Insufficient data for {symbol} - Got {len(rates)} bars, need {MIN_BARS_REQUIRED}+",
                "ERROR",
                critical=True,
            )
            return
        df = _closed_candles(rates)
        if len(df) < MIN_BARS_REQUIRED:
            return

        indicators = self.calculate_indicators(df, symbol)
        phase = self.determine_strategy_phase(symbol, df, indicators)
        if state["phase"] != phase:
            price = f"{indicators.get('current_price', 0):.{state.get('digits', 5)}f}"
            self.terminal_log(
                f" {symbol}: {state['phase']} -> {phase} | Price: {price} | "
                f"Trend: {indicators.get('trend', 'UNKNOWN')}",
                phase.replace("WAITING_", ""),
            )
            state["phase"] = phase
            self.log_phase_summary()
        self._store_results(symbol, state, df, indicators)

    def _store_results(self, symbol, state, df, indicators):
        """Keep the latest data for the GUI and for the next candle."""
        state["indicators"] = indicators
        state["last_update"] = datetime.now()
        self.chart_data[symbol] = {
            "df": df.tail(CHART_DISPLAY_BARS),
            "indicators": indicators,
            "timestamp": state["last_update"],
        }


def _closed_candles(rates):
    """Convert MT5 rates to a DataFrame without the candle that is still forming."""
    df = pd.DataFrame(rates)
    df["time"] = pd.to_datetime(df["time"], unit="s")
    return df.iloc[:-1].copy()
