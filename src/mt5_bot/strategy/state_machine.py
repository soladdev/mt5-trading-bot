"""The entry strategy as a state machine, advanced once per closed candle.

::

    SCANNING --crossover--> ARMED --pullback--> WINDOW_OPEN --breakout--> IN_TRADE

An armed setup that fails goes back to SCANNING. A window that expires or
breaks the wrong way goes back to ARMED. See docs/ARCHITECTURE.md.
"""

from datetime import datetime

from mt5_bot.dependencies import mt5, pd
from mt5_bot.strategy.values import to_bool

CANDLE_MINUTES = 5


class StateMachineMixin:
    """Moves each symbol through the entry states and places the trade."""

    def determine_strategy_phase(self, symbol, df, indicators):
        """Process the latest closed candle for one symbol.

        Returns the resulting entry state.
        """
        if pd is None or mt5 is None:
            self.terminal_log(f"[X] {symbol}: Dependencies not available", "ERROR", critical=True)
            return "ERROR"

        state = self.strategy_states[symbol]
        config = self.strategy_configs.get(symbol, {})
        if self._sync_with_open_position(symbol, state):
            return "IN_TRADE"

        candle_time = df["time"].iloc[-1] if len(df) > 0 else datetime.now()
        if len(df) > 0 and state.get("last_candle_time") != candle_time:
            state["current_bar"] += 1
            state["last_candle_time"] = candle_time

        try:
            self._log_setup_in_progress(symbol, state, df)
            if state["entry_state"] in ("ARMED_LONG", "ARMED_SHORT"):
                self._apply_global_invalidation(symbol, state, df)

            # Trading hours are checked only at entry; setups may form at any time
            entry_state = state["entry_state"]
            if entry_state == "SCANNING":
                entry_state = self._handle_scanning(symbol, state, config, df, indicators, candle_time)
            elif entry_state in ("ARMED_LONG", "ARMED_SHORT"):
                entry_state = self._handle_armed(symbol, state, config, df)
            elif entry_state == "WINDOW_OPEN":
                entry_state = self._handle_window_open(symbol, state, config, df, candle_time)
            state["last_update"] = datetime.now()
            return entry_state
        except Exception as e:
            self.terminal_log(f"[X] Phase determination error: {e}", "ERROR", critical=True)
            self.logger.exception("Phase determination failed for %s", symbol)
            return state["entry_state"]

    # ------------------------------------------------------------------
    # Checks that run before the state handlers
    # ------------------------------------------------------------------

    def _sync_with_open_position(self, symbol, state):
        """Match the state to the broker's open positions.

        Returns True while a position is open, which blocks new signals.
        """
        positions = mt5.positions_get(symbol=symbol)
        if positions:
            ticket = positions[0].ticket
            if state["entry_state"] == "IN_TRADE":
                self.terminal_log(
                    f" {symbol}: Position still open (Ticket #{ticket}) - Skipping signal detection", "DEBUG"
                )
            else:
                self.terminal_log(
                    f"🔄 {symbol}: Detected ORPHAN POSITION (Ticket #{ticket}) - Syncing state to IN_TRADE",
                    "WARNING",
                    critical=True,
                )
                state["entry_state"] = state["phase"] = "IN_TRADE"
                state["armed_direction"] = "LONG" if positions[0].type == mt5.ORDER_TYPE_BUY else "SHORT"
            return True

        if state["entry_state"] == "IN_TRADE":
            self.terminal_log(f" {symbol}: Position closed - Unlocking for new signals", "INFO", critical=True)
            self._reset_entry_state(symbol)
        elif state["entry_state"] == "ARMED_SHORT":
            # Short pullback entries are switched off for every symbol
            self.terminal_log(
                f" {symbol}: EMERGENCY RESET - ARMED_SHORT detected but SHORTS DISABLED globally!",
                "ERROR",
                critical=True,
            )
            self._reset_entry_state(symbol)
            if "crossover_data" in state:
                state["crossover_data"]["bearish_crossover"] = False
        return False

    def _log_setup_in_progress(self, symbol, state, df):
        """Write a debug line for symbols that are past the scanning stage."""
        entry_state = state["entry_state"]
        if entry_state in ("ARMED_LONG", "ARMED_SHORT"):
            self.terminal_log(
                f" STATE: {symbol} processing | state={entry_state} | "
                f"pullback_count={state.get('pullback_candle_count', 0)} | df_len={len(df)}",
                "DEBUG",
                critical=True,
            )
        elif entry_state == "WINDOW_OPEN":
            self.terminal_log(
                f" WINDOW: {symbol} monitoring | state={entry_state} | "
                f"direction={state.get('armed_direction', 'Unknown')} | "
                f"active={state.get('window_active', False)} | df_len={len(df)}",
                "DEBUG",
                critical=True,
            )

    def _apply_global_invalidation(self, symbol, state, df):
        """Cancel an armed setup when price crosses back against it.

        This needs both an opposing crossover and a candle of the same colour.
        """
        crossovers = state.get("crossover_data", {})
        bullish_cross = crossovers.get("bullish_crossover", False)
        bearish_cross = crossovers.get("bearish_crossover", False)
        if not (bullish_cross or bearish_cross):
            return

        is_red, is_green = _candle_colour(df.iloc[-1]) if len(df) else (False, False)
        if state["entry_state"] == "ARMED_LONG" and bearish_cross and is_red:
            reason = "Bearish crossover + RED candle in ARMED_LONG"
        elif state["entry_state"] == "ARMED_SHORT" and bullish_cross and is_green:
            reason = "Bullish crossover + GREEN candle in ARMED_SHORT"
        else:
            self.terminal_log(
                f"🔍 {symbol}: {'Bearish' if bearish_cross else 'Bullish'} crossover detected "
                f"but last candle is {'RED' if is_red else 'GREEN'} - No invalidation",
                "INFO",
                critical=True,
            )
            return
        self.terminal_log(f"⛔ {symbol}: GLOBAL INVALIDATION - {reason}", "WARNING", critical=True)
        self._reset_entry_state(symbol)

    # ------------------------------------------------------------------
    # SCANNING: wait for a crossover
    # ------------------------------------------------------------------

    def _handle_scanning(self, symbol, state, config, df, indicators, candle_time):
        """Arm the symbol, or enter at once if its pullback step is disabled."""
        crossovers = state.get("crossover_data", {})
        if crossovers.get("bullish_crossover", False):
            direction = "LONG"
        elif crossovers.get("bearish_crossover", False) and to_bool(config.get("ENABLE_SHORT_TRADES", "False")):
            direction = "SHORT"
        else:
            return "SCANNING"

        # Consume the signal so it cannot arm the symbol twice
        state["crossover_data"] = {
            "bullish_crossover": False,
            "bearish_crossover": False,
            "candle_time": crossovers.get("candle_time", candle_time),
        }
        price = f"{df['close'].iloc[-1]:.{state.get('digits', 5)}f}"

        if to_bool(config.get(f"{direction}_USE_PULLBACK_ENTRY", "True")):
            return self._arm(symbol, state, config, df, indicators, direction, price)

        self.terminal_log(
            f" {symbol}: {direction} CROSSOVER - STANDARD MODE (No pullback) | Price: {price}",
            "SUCCESS",
            critical=True,
        )
        self.terminal_log(f" {symbol}: Entering immediately (pullback system disabled)", "INFO", critical=True)
        if self._execute_entry(symbol, direction, df, candle_time, config):
            self.terminal_log(f"[OK] {symbol}: STANDARD ENTRY executed at {price}", "SUCCESS", critical=True)
        else:
            self.terminal_log(f"[X] {symbol}: STANDARD ENTRY failed - Reset to SCANNING", "ERROR", critical=True)
        # The next candle finds the open position and switches to IN_TRADE
        self._reset_entry_state(symbol)
        return "SCANNING"

    def _arm(self, symbol, state, config, df, indicators, direction, price):
        """Record the signal and start waiting for a pullback."""
        entry_state = f"ARMED_{direction}"
        signal_time = df["time"].iloc[-1]
        atr = indicators.get("atr")
        state.update(
            entry_state=entry_state,
            phase="WAITING_PULLBACK",
            armed_direction=direction,
            pullback_candle_count=0,
            signal_detection_atr=None if atr is None else float(atr),
            candle_sequence_counter=0,
            armed_at_candle_time=signal_time,
        )
        if len(df) >= 2:
            # The backtest treats the candle before the crossover as the trigger
            trigger = df.iloc[-2]
            is_red, is_green = _candle_colour(trigger)
            state["signal_trigger_candle"] = {
                "open": float(trigger["open"]),
                "close": float(trigger["close"]),
                "high": float(trigger["high"]),
                "low": float(trigger["low"]),
                "datetime": trigger["time"],
                "is_bullish": is_green,
                "is_bearish": is_red,
            }
            # The crossover candle itself must not count as a pullback candle
            state["last_pullback_check_candle"] = signal_time

        colour = "BEARISH (Red)" if direction == "LONG" else "BULLISH (Green)"
        self.terminal_log(
            f" {symbol}: {direction} CROSSOVER - State: SCANNING -> {entry_state} | Price: {price}",
            "SUCCESS",
            critical=True,
        )
        self.terminal_log(
            f" {symbol}: PULLBACK MODE - Monitoring for {_pullback_candles(config, direction)} "
            f"{colour} pullback candles...",
            "INFO",
            critical=True,
        )
        self.terminal_log(f" {symbol}: Candle sequence tracker initialized at {signal_time}", "INFO", critical=True)
        return entry_state

    # ------------------------------------------------------------------
    # ARMED: count pullback candles
    # ------------------------------------------------------------------

    def _handle_armed(self, symbol, state, config, df):
        """Check every new candle until the pullback completes or fails."""
        direction = state["armed_direction"]
        self.terminal_log(
            f" DEBUG: {symbol} entered ARMED pullback check | armed_direction={direction} | df_len={len(df)}",
            "DEBUG",
            critical=True,
        )
        if len(df) < 1:
            return state["entry_state"]
        self._log_data_gaps(symbol, df)

        last_closed = df["time"].iloc[-1]
        last_checked = state.get("last_pullback_check_candle", "NONE")
        self.terminal_log(
            f" DEBUG: {symbol} pullback candle check | last_closed={last_closed} | "
            f"last_checked={last_checked} | Same? {last_closed == last_checked}",
            "DEBUG",
            critical=True,
        )

        candles = self._unprocessed_candles(symbol, df, last_checked, last_closed)
        if last_checked == last_closed and len(candles) <= 1:
            self.terminal_log(
                f">> WAITING: {symbol} {direction} waiting for next "
                f"{'Bearish' if direction == 'LONG' else 'Bullish'} candle | "
                f"count={state.get('pullback_candle_count', 0)}/2",
                "INFO",
            )
            return state["entry_state"]
        if len(candles) == 0:
            return state["entry_state"]

        required = _pullback_candles(config, direction)
        for index, candle in candles.iterrows():
            result = self._check_pullback_candle(symbol, state, config, df, index, candle, required)
            if result == "SCANNING":
                return result
            if result == "WINDOW_OPEN":
                break

        self._finish_pullback_check(symbol, state, candles, required, last_closed)
        return state["entry_state"]

    def _check_pullback_candle(self, symbol, state, config, df, index, candle, required):
        """Process one candle while armed.

        Returns the new entry state, or None to keep waiting.
        """
        direction = state["armed_direction"]
        time_text = candle["time"].strftime("%Y-%m-%d %H:%M:%S")
        prices = f"O:{candle['open']:.5f} H:{candle['high']:.5f} L:{candle['low']:.5f} C:{candle['close']:.5f}"
        state["candle_sequence_counter"] = state.get("candle_sequence_counter", 0) + 1
        self.terminal_log(
            f" CHECKING CANDLE #{state['candle_sequence_counter']}: {symbol} {direction} | Time: {time_text} | "
            f"{prices} | Pullback: {state.get('pullback_candle_count', 0)}/{required}",
            "INFO",
            critical=True,
        )

        is_red, is_green = _candle_colour(candle)
        bullish_cross, bearish_cross = self.check_crossover_at_candle(symbol, df, df.index.get_loc(index), config)
        reason = None
        if direction == "LONG" and bearish_cross and is_red:
            reason = "Bearish crossover + RED candle during ARMED_LONG"
        elif direction == "SHORT" and bullish_cross and is_green:
            reason = "Bullish crossover + GREEN candle during ARMED_SHORT"
        if reason:
            self.terminal_log(f"⛔ {symbol}: GLOBAL INVALIDATION at {time_text} - {reason}", "WARNING", critical=True)
            self._reset_entry_state(symbol)
            return "SCANNING"
        if bearish_cross or bullish_cross:
            self.terminal_log(
                f"🔍 {symbol}: {'Bearish' if bearish_cross else 'Bullish'} crossover at {time_text} "
                f"but candle is {'RED' if is_red else 'GREEN'} - No invalidation",
                "INFO",
                critical=True,
            )

        state["last_pullback_check_candle"] = candle["time"]
        if not {"LONG": is_red, "SHORT": is_green}.get(direction, False):
            self.terminal_log(f"[T] {symbol}: Pullback failed (wrong candle color) - Resetting to SCANNING", "NORMAL")
            self._reset_entry_state(symbol)
            return "SCANNING"

        state["pullback_candle_count"] += 1
        count = state["pullback_candle_count"]
        self.terminal_log(
            f">> PULLBACK CANDLE: {symbol} {direction} #{count}/{required} | "
            f"{'BEARISH (Red)' if is_red else 'BULLISH (Green)'} | {prices}",
            "INFO",
            critical=True,
        )
        if count < required:
            self.terminal_log(
                f" {symbol}: {'Bearish' if direction == 'LONG' else 'Bullish'} pullback #{count}/{required} "
                f"detected (need {required - count} more)",
                "INFO",
                critical=True,
            )
            return None

        state["last_pullback_candle_high"] = float(candle["high"])
        state["last_pullback_candle_low"] = float(candle["low"])
        self._open_breakout_window(symbol, state, config)
        self.terminal_log(
            f"[OK] {symbol}: Pullback CONFIRMED ({count}/{required}) - Window OPENING", "SUCCESS", critical=True
        )
        return "WINDOW_OPEN"

    def _unprocessed_candles(self, symbol, df, last_checked, last_closed):
        """Return every candle since the last check, so none is ever skipped."""
        if not isinstance(last_checked, pd.Timestamp):
            self.terminal_log(f" {symbol}: First pullback check - processing latest candle", "INFO", critical=True)
            return df.tail(1)

        candles = df[df["time"] > last_checked]
        if len(candles) == 0:
            return candles
        if len(candles) == 1:
            self.terminal_log(f"[OK] {symbol}: 1 new candle to process (consecutive check)", "INFO", critical=True)
        else:
            gap = (last_closed - last_checked).total_seconds() / 60
            for message, level in (
                (f" CRITICAL: {symbol} DETECTED GAP! Skipped {len(candles) - 1} candle(s)", "WARNING"),
                (
                    f" {symbol}: Last checked: {last_checked} | Latest: {last_closed} | Time gap: {gap:.0f} min",
                    "WARNING",
                ),
                (f"? {symbol}: Processing ALL {len(candles)} unprocessed candles to catch up...", "INFO"),
            ):
                self.terminal_log(message, level, critical=True)
            for number, candle_time in enumerate(candles["time"], start=1):
                self.terminal_log(f"   Candle #{number}: {candle_time}", "INFO", critical=True)

        first = candles["time"].iloc[0]
        expected = last_checked + pd.Timedelta(minutes=CANDLE_MINUTES)
        if first != expected:
            gap = (first - last_checked).total_seconds() / 60
            self.terminal_log(
                f" {symbol}: Non-consecutive candles detected! Expected {expected}, got {first} (gap: {gap:.0f} min)",
                "WARNING",
                critical=True,
            )
        return candles

    def _log_data_gaps(self, symbol, df):
        """Warn about missing candles in the downloaded history."""
        minutes = df["time"].diff().dt.total_seconds() / 60
        gaps = minutes[minutes > CANDLE_MINUTES]
        if len(gaps) == 0:
            return
        self.terminal_log(f" {symbol}: DataFrame has {len(gaps)} gap(s) in historical data!", "WARNING", critical=True)
        for index, size in gaps.items():
            self.terminal_log(f"   Gap at {df['time'].iloc[index]}: {size:.0f} min", "WARNING", critical=True)

    def _finish_pullback_check(self, symbol, state, candles, required, last_closed):
        """Log the outcome and make sure the next check starts after ``last_closed``."""
        if len(candles) > 1:
            self.terminal_log(
                f"[OK] {symbol}: Processed {len(candles)} candles | "
                f"Final pullback count: {state.get('pullback_candle_count', 0)}/{required}",
                "INFO",
                critical=True,
            )
        last_processed = state["last_pullback_check_candle"]
        if last_processed == last_closed:
            self.terminal_log(
                f"[OK] {symbol}: Sequence validation PASSED - Latest candle processed", "INFO", critical=True
            )
            return
        # The window opened before the newest candle was reached
        self.terminal_log(
            f" {symbol}: Sequence validation WARNING - Last processed: {last_processed}, Expected: {last_closed}",
            "WARNING",
            critical=True,
        )
        state["last_pullback_check_candle"] = last_closed
        self.terminal_log(f" {symbol}: Force synced last_pullback_check_candle to {last_closed}", "INFO", critical=True)

    # ------------------------------------------------------------------
    # WINDOW_OPEN: wait for a breakout
    # ------------------------------------------------------------------

    def _open_breakout_window(self, symbol, state, config):
        """Set the price limits and lifetime of the breakout window.

        The limits are the high and low of the last pullback candle, widened by
        a fraction of its range. Every setting used here is checked at startup.
        """
        direction = state["armed_direction"]
        start_bar = state["current_bar"]
        if to_bool(config["USE_WINDOW_TIME_OFFSET"]):
            start_bar += int(state["pullback_candle_count"] * float(config["WINDOW_OFFSET_MULTIPLIER"]))
        duration = int(config[f"{direction}_ENTRY_WINDOW_PERIODS"])

        high = state["last_pullback_candle_high"]
        low = state["last_pullback_candle_low"]
        margin = (high - low) * float(config["WINDOW_PRICE_OFFSET_MULTIPLIER"])
        state.update(
            entry_state="WINDOW_OPEN",
            phase="WAITING_BREAKOUT",
            window_active=True,
            window_bar_start=start_bar,
            window_expiry_bar=start_bar + duration,
            window_top_limit=high + margin,
            window_bottom_limit=low - margin,
        )
        digits = state.get("digits", 5)
        self.terminal_log(
            f" {symbol}: Window OPENED ({direction}) | Top: {state['window_top_limit']:.{digits}f} | "
            f"Bottom: {state['window_bottom_limit']:.{digits}f} | Duration: {duration} bars",
            "SUCCESS",
            critical=True,
        )

    def _handle_window_open(self, symbol, state, config, df, candle_time):
        """Enter on a breakout, or go back to waiting for a pullback."""
        direction = state["armed_direction"]
        self.terminal_log(
            f" {symbol}: WINDOW_OPEN phase | Direction={direction} | Bar={state['current_bar']} | DF_len={len(df)}",
            "DEBUG",
            critical=True,
        )
        result = self._check_breakout(symbol, state, config, df, candle_time)
        self.terminal_log(f" {symbol}: Window check result = {result}", "DEBUG", critical=True)

        if result == "SUCCESS":
            return self._enter_on_breakout(symbol, state, config, df, candle_time)
        if result == "EXPIRED":
            self.terminal_log(f" {symbol}: Window EXPIRED - Returning to pullback search", "WARNING", critical=True)
            return self._rearm(state, direction)
        if result == "FAILURE":
            self.terminal_log(
                f"[X] {symbol}: Failure boundary broken - Returning to pullback search", "WARNING", critical=True
            )
            return self._rearm(state, direction)
        return "WINDOW_OPEN"

    def _check_breakout(self, symbol, state, config, df, candle_time):
        """Compare the latest candle with the window limits.

        A candle that breaks both limits counts as a success, as in the backtest.

        Returns:
            'PENDING' (window not started), 'EXPIRED', 'SUCCESS', 'FAILURE',
            or None while price stays inside the window.
        """
        direction = state["armed_direction"]
        bar, start, expiry = state["current_bar"], state["window_bar_start"], state["window_expiry_bar"]
        self.terminal_log(
            f" PHASE4: {symbol} | Direction={direction} | Bar={bar} | DF_len={len(df)}", "DEBUG", critical=True
        )
        if bar < start:
            self.terminal_log(f" {symbol}: Window PENDING (bar {bar} < start {start})", "DEBUG", critical=True)
            return "PENDING"
        if bar > expiry:
            self.terminal_log(f" {symbol}: Window EXPIRED (bar {bar} > expiry {expiry})", "WARNING", critical=True)
            return "EXPIRED"
        if len(df) < 1:
            self.terminal_log(f"[X] {symbol}: No price data in DF!", "ERROR", critical=True)
            return None

        digits = state.get("digits", 5)
        high, low, close = (df[column].iloc[-1] for column in ("high", "low", "close"))
        top, bottom = state["window_top_limit"], state["window_bottom_limit"]
        self.terminal_log(
            f" {symbol}: Price | High={high:.{digits}f} Low={low:.{digits}f} Close={close:.{digits}f}",
            "DEBUG",
            critical=True,
        )
        self.terminal_log(
            f" {direction} WINDOW CHECK: {symbol} | High={high:.{digits}f} Low={low:.{digits}f} | "
            f"Top_Limit={top:.{digits}f} Bottom_Limit={bottom:.{digits}f}",
            "DEBUG",
            critical=True,
        )

        broke_top, broke_bottom = high >= top, low <= bottom
        succeeded, failed = (broke_top, broke_bottom) if direction == "LONG" else (broke_bottom, broke_top)
        if succeeded:
            if self._is_in_trading_time_range(candle_time, config):
                return "SUCCESS"
            self.terminal_log(f"[T] {symbol}: Breakout detected but outside trading hours", "WARNING", critical=True)
            self._reset_entry_state(symbol)
            return "EXPIRED"
        if failed:
            if direction == "LONG":
                detail = f"Price {low:.{digits}f} broke BELOW bottom limit {bottom:.{digits}f}"
            else:
                detail = f"Price {high:.{digits}f} broke ABOVE top limit {top:.{digits}f}"
            self.terminal_log(f"[X] {symbol}: {direction} FAILURE - {detail}", "WARNING", critical=True)
            return "FAILURE"

        self.terminal_log(f" {symbol}: Window monitoring - No breakout yet (within boundaries)", "DEBUG", critical=True)
        return None

    def _enter_on_breakout(self, symbol, state, config, df, candle_time):
        """Recheck the entry conditions with fresh data, then place the order."""
        direction = state["armed_direction"]
        price = float(df["close"].iloc[-1])
        self.terminal_log(f"[OK] {symbol}: BREAKOUT detected - Validating entry conditions...", "INFO", critical=True)

        blocked_by = self._breakout_blocker(symbol, state, config, df, direction)
        if blocked_by:
            self.terminal_log(f"[X] {symbol}: Entry blocked {blocked_by}", "WARNING", critical=True)
            self.terminal_log(
                f"[!] {symbol}: ENTRY ABORTED - Filters failed at breakout time", "WARNING", critical=True
            )
            self._reset_entry_state(symbol)
            return "SCANNING"
        self.terminal_log(
            f"[OK] {symbol}: All entry filters PASSED. Price: {price:.{state.get('digits', 5)}f}",
            "SUCCESS",
            critical=True,
        )

        executed = False
        if self._validate_time_filter(symbol, candle_time, direction):
            executed = self.execute_trade(symbol, direction, price, config)
        else:
            self.terminal_log(
                f" {symbol}: ENTRY BLOCKED - Breakout detected outside trading hours", "WARNING", critical=True
            )

        if not executed:
            self.terminal_log(f" {symbol}: Trade execution failed!", "WARNING", critical=True)
            self._reset_entry_state(symbol)
            return "SCANNING"
        self.terminal_log(f" {symbol}: Trade executed successfully!", "SUCCESS", critical=True)
        state["entry_state"] = "IN_TRADE"
        state["phase"] = "TRADE_ACTIVE"
        self.terminal_log(
            f" {symbol}: State locked - Will not accept new signals until position closes", "INFO", critical=True
        )
        return "IN_TRADE"

    def _breakout_blocker(self, symbol, state, config, df, direction):
        """Return why the entry is blocked, or None if every filter passes."""
        indicators = self.calculate_indicators(df, symbol)
        fast, medium, slow, confirm = (
            indicators.get(f"ema_{name}", 0) for name in ("fast", "medium", "slow", "confirm")
        )
        if not self._validate_ema_ordering(symbol, confirm, fast, medium, slow, direction):
            return "by EMA Ordering (Trend Broken)"
        if not self._validate_price_filter(symbol, df, direction):
            return "by Price Filter (Trend Reversal)"
        if not self._validate_ema_position_filter(symbol, df, fast, medium, slow, direction):
            return "by EMA Position Filter"
        if not self._validate_angle_filter(symbol, df, direction):
            return "by Angle Filter at breakout"

        trigger = state.get("signal_trigger_candle")
        if trigger and to_bool(config.get(f"{direction}_USE_CANDLE_DIRECTION_FILTER", "False")):
            if not trigger["is_bullish" if direction == "LONG" else "is_bearish"]:
                return "- Original trigger candle direction invalid"
        return None

    # ------------------------------------------------------------------
    # Resets
    # ------------------------------------------------------------------

    @staticmethod
    def _rearm(state, direction):
        """Close the window and wait for a new pullback in the same direction."""
        entry_state = f"ARMED_{direction}"
        state.update(
            entry_state=entry_state,
            phase="WAITING_PULLBACK",
            pullback_candle_count=0,
            window_active=False,
            window_bar_start=None,
            window_expiry_bar=None,
            window_top_limit=None,
            window_bottom_limit=None,
        )
        return entry_state

    def _reset_entry_state(self, symbol):
        """Forget the current setup and go back to SCANNING."""
        self.strategy_states[symbol].update(
            entry_state="SCANNING",
            phase="NORMAL",
            armed_direction=None,
            pullback_candle_count=0,
            signal_trigger_candle=None,
            last_pullback_candle_high=None,
            last_pullback_candle_low=None,
            window_active=False,
            window_bar_start=None,
            window_expiry_bar=None,
            window_top_limit=None,
            window_bottom_limit=None,
        )


def _candle_colour(candle):
    """Return (is_red, is_green). Both are False when open equals close."""
    return candle["close"] < candle["open"], candle["close"] > candle["open"]


def _pullback_candles(config, direction):
    """Number of pullback candles the strategy waits for."""
    return int(config.get(f"{direction}_PULLBACK_MAX_CANDLES", 2))
