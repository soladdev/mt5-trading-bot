"""Indicator calculation and EMA crossover detection."""

from mt5_bot.dependencies import pd
from mt5_bot.strategy.indicators import average_true_range, crossed_emas, ema, ema_periods
from mt5_bot.strategy.values import to_float, to_int

MIN_BARS_FOR_CROSSOVER = 20
FALLBACK_ATR = 0.0001


class SignalMixin:
    """Turns closed candles into indicator values and crossover signals."""

    def calculate_indicators(self, df, symbol):
        """Calculate all indicators for one symbol and check for new crossovers.

        ``df`` must contain closed candles only.
        """
        indicators = {}
        try:
            config = self.strategy_configs.get(symbol, {})
            periods = ema_periods(config)
            atr_period = to_int(config.get("atr_length", "10"))

            if periods.fast == periods.medium:
                self.terminal_log(
                    f" {symbol}: Fast EMA ({periods.fast}) equals Medium EMA ({periods.medium}) - Trend Cloud ineffective",
                    "WARNING",
                )
            if df is None or len(df) < max(*periods, atr_period):
                self.terminal_log(
                    f" Insufficient data for {symbol}: {len(df) if df is not None else 'None'} bars", "WARNING"
                )
                return indicators

            close = df["close"]
            price = close.iloc[-1]
            latest = {period: ema(close, period).iloc[-1] for period in set(periods)}
            for name, period in periods._asdict().items():
                indicators[f"ema_{name}"] = latest[period]
                indicators[f"ema_{name}_period"] = period
            indicators["ema_confirm"] = price  # an EMA of period 1 is the close
            indicators["current_price"] = price

            atr = average_true_range(df, atr_period)
            if pd.isna(atr) or atr <= 0:
                atr = FALLBACK_ATR
                self.terminal_log(
                    f" {symbol}: ATR calculation returned invalid value, using fallback: {atr}",
                    "WARNING",
                    critical=True,
                )
            indicators["atr"] = atr
            indicators["atr_period"] = atr_period
            self.terminal_log(f" ATR: {symbol} | Period={atr_period} | Value={atr:.5f} | Bars={len(df)}", "INFO")

            # Preview levels for the GUI; execute_trade() works out the real ones
            sl_multiplier = to_float(config.get("long_atr_sl_multiplier", "1.5"))
            tp_multiplier = to_float(config.get("long_atr_tp_multiplier", "10.0"))
            indicators["sl_multiplier"] = sl_multiplier
            indicators["tp_multiplier"] = tp_multiplier
            indicators["sl_level"] = price - atr * sl_multiplier
            indicators["tp_level"] = price + atr * tp_multiplier

            fast, medium, slow = (indicators[f"ema_{name}"] for name in ("fast", "medium", "slow"))
            if fast > medium > slow:
                indicators["trend"] = "BULLISH"
            elif fast < medium < slow:
                indicators["trend"] = "BEARISH"
            else:
                indicators["trend"] = "SIDEWAYS"

            self.detect_ema_crossovers(symbol, indicators, df)
            self.terminal_log(f"[OK] {symbol} indicators calculated successfully", "SUCCESS")
        except Exception as e:
            self.terminal_log(f"[X] Error calculating indicators for {symbol}: {e}", "ERROR", critical=True)
            indicators["error"] = str(e)
        return indicators

    def check_crossover_at_candle(self, symbol, df, candle_idx, config):
        """Check one earlier candle for crossovers, used when catching up on missed candles.

        Returns:
            tuple: (has_bullish_crossover, has_bearish_crossover)
        """
        try:
            periods = ema_periods(config)
            candles_needed = max(periods.fast, periods.medium, periods.slow) + 5
            if candle_idx >= len(df) or candle_idx + 1 < candles_needed:
                return False, False
            up, down = crossed_emas(df["close"].iloc[: candle_idx + 1], periods)
            return bool(up), bool(down)
        except Exception as e:
            self.terminal_log(f"[X] {symbol}: Error checking crossover at candle: {e}", "ERROR", critical=True)
            return False, False

    def detect_ema_crossovers(self, symbol, indicators, df):
        """Store crossovers on the latest closed candle for the state machine.

        Each candle is processed once. A bullish crossover is kept only when it
        passes every entry filter. Bearish ones are always kept because they
        cancel an armed long setup.
        """
        if len(df) < 2:
            return
        try:
            candle_time = df["time"].iloc[-1]
            first_candle = self.first_candle_seen.setdefault(symbol, candle_time)
            state = self.strategy_states.get(symbol, {})
            if candle_time == state.get("last_crossover_check_candle"):
                return
            state["last_crossover_check_candle"] = candle_time
            if len(df) < MIN_BARS_FOR_CROSSOVER:
                return

            up, down = crossed_emas(df["close"], ema_periods(self.strategy_configs.get(symbol, {})))
            if up:
                self.terminal_log(
                    f"? {symbol}: Confirm EMA CROSSED ABOVE {'/'.join(up)} EMA - BULLISH! (Candle: {candle_time})",
                    "SUCCESS",
                    critical=True,
                )
            if down:
                self.terminal_log(
                    f" {symbol}: Confirm EMA CROSSED BELOW {'/'.join(down)} EMA - BEARISH! (Candle: {candle_time})",
                    "ERROR",
                    critical=True,
                )

            # The first candle opened before monitoring started, so it must not trigger a setup
            is_stale = candle_time <= first_candle
            bullish = bool(up) and not is_stale and self._long_signal_passes_filters(symbol, indicators, df)
            if down:
                self.terminal_log(
                    f" {symbol}: Bearish crossover detected - Will trigger GLOBAL INVALIDATION if ARMED_LONG",
                    "INFO",
                    critical=True,
                )

            if symbol in self.strategy_states:
                state["crossover_data"] = {
                    "bullish_crossover": bullish,
                    "bearish_crossover": bool(down) and not is_stale,
                    "candle_time": candle_time,
                }
        except Exception as e:
            self.terminal_log(f"[X] Crossover detection error for {symbol}: {e}", "ERROR", critical=True)

    def _long_signal_passes_filters(self, symbol, indicators, df):
        """Run every entry filter on a bullish crossover and log each result.

        Trading hours are not checked here, only at the breakout.
        """
        self.terminal_log(f" {symbol}: Bullish crossover detected - validating ALL filters...", "INFO", critical=True)
        if "atr" in indicators:
            df = df.assign(atr=indicators["atr"])

        fast, medium, slow = self._crossover_emas(df["close"], symbol)
        price = df["close"].iloc[-1]
        # All filters run even after a failure so the log shows every reason
        checks = (
            ("ATR filter", lambda: self._validate_atr_filter(symbol, df, "LONG")),
            ("Angle filter", lambda: self._validate_angle_filter(symbol, df, "LONG")),
            ("Price filter", lambda: self._validate_price_filter(symbol, df, "LONG")),
            ("Candle Direction", lambda: self._validate_candle_direction(symbol, df, "LONG")),
            ("EMA Ordering", lambda: self._validate_ema_ordering(symbol, price, fast, medium, slow, "LONG")),
            ("EMA Position", lambda: self._validate_ema_position_filter(symbol, df, fast, medium, slow, "LONG")),
        )
        all_passed = True
        for name, check in checks:
            passed = check()
            all_passed = all_passed and passed
            self.terminal_log(
                f"    {symbol}: {name} -> {'[OK] PASS' if passed else '[X] FAIL'}", "DEBUG", critical=True
            )

        if all_passed:
            self.terminal_log(
                f"[OK] {symbol}: LONG crossover PASSED ALL FILTERS - Ready to ARM", "SUCCESS", critical=True
            )
        else:
            self.terminal_log(
                f"[X] {symbol}: LONG crossover REJECTED - One or more filters failed", "WARNING", critical=True
            )
        return all_passed

    def _crossover_emas(self, close, symbol):
        """Latest fast, medium and slow EMAs, weighted as in :func:`crossed_emas`."""
        periods = ema_periods(self.strategy_configs.get(symbol, {}))
        return tuple(close.ewm(span=period).mean().iloc[-1] for period in (periods.fast, periods.medium, periods.slow))
