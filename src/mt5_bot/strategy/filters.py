"""Entry filters. Each returns True when a trade is allowed."""

import math
from datetime import timedelta

from mt5_bot.dependencies import pd
from mt5_bot.strategy.values import to_bool, to_int


class FilterMixin:
    """Entry filters. Each returns True when a trade is allowed."""

    def _validate_atr_filter(self, symbol, df, direction="LONG"):
        """Validate ATR volatility filter - UNIVERSAL for all assets

        Checks:
        1. ATR range (min/max thresholds)
        2. ATR increment filter (positive changes)
        3. ATR decrement filter (negative changes)

        Returns:
            bool: True if ATR passes all filters (or filter disabled), False otherwise
        """
        if df is None or len(df) < 2 or "atr" not in df.columns:
            return True  # Cannot validate, allow to pass

        try:
            config = self.strategy_configs.get(symbol, {})

            # Check if ATR filter enabled
            filter_key = f"{direction}_USE_ATR_FILTER"
            filter_enabled = config.get(filter_key, "False")

            if not to_bool(filter_enabled):
                return True  # Filter disabled

            # Get current ATR
            current_atr = df["atr"].iloc[-1]
            if pd.isna(current_atr) or current_atr <= 0:
                return False  # Invalid ATR

            # Check ATR range
            min_key = f"{direction}_ATR_MIN_THRESHOLD"
            max_key = f"{direction}_ATR_MAX_THRESHOLD"
            min_atr = float(config.get(min_key, 0.0))
            max_atr = float(config.get(max_key, 999.0))

            if current_atr < min_atr or current_atr > max_atr:
                self.terminal_log(
                    f"[X] {symbol} {direction}: ATR {current_atr:.6f} outside range [{min_atr:.6f}, {max_atr:.6f}]",
                    "WARNING",
                    critical=True,
                )
                return False

            # Check ATR increment/decrement filters
            # CRITICAL FIX: Calculate change from SIGNAL DETECTION, not previous bar
            # Matches strategy logic: self.entry_atr_increment = current_atr - self.signal_detection_atr

            state = self.strategy_states.get(symbol, {})
            signal_atr = state.get("signal_detection_atr")

            atr_change = 0.0
            has_valid_change = False

            if signal_atr is not None and signal_atr > 0:
                # Correct calculation: Change since signal detection (Phase 1)
                atr_change = current_atr - signal_atr
                has_valid_change = True
            elif len(df) >= 2:
                # Fallback: 1-bar change (only if signal ATR missing, e.g. after restart)
                prev_atr = df["atr"].iloc[-2]
                if not pd.isna(prev_atr) and prev_atr > 0:
                    atr_change = current_atr - prev_atr
                    has_valid_change = True
                    self.terminal_log(f" {symbol}: Using 1-bar ATR change (Signal ATR missing)", "DEBUG")

            if has_valid_change:
                # Increment filter (positive changes)
                incr_key = f"{direction}_USE_ATR_INCREMENT_FILTER"
                if to_bool(config.get(incr_key, "False")) and atr_change >= 0:
                    min_incr = float(config.get(f"{direction}_ATR_INCREMENT_MIN_THRESHOLD", 0.0))
                    max_incr = float(config.get(f"{direction}_ATR_INCREMENT_MAX_THRESHOLD", 999.0))

                    if atr_change < min_incr or atr_change > max_incr:
                        self.terminal_log(
                            f"[X] {symbol} {direction}: ATR increment {atr_change:+.6f} outside range [{min_incr:.6f}, {max_incr:.6f}]",
                            "WARNING",
                            critical=True,
                        )
                        return False
                    else:
                        self.terminal_log(
                            f"[OK] {symbol} {direction}: ATR increment {atr_change:+.6f} OK [{min_incr:.6f}, {max_incr:.6f}]",
                            "INFO",
                        )

                # Decrement filter (negative changes)
                decr_key = f"{direction}_USE_ATR_DECREMENT_FILTER"
                if to_bool(config.get(decr_key, "False")) and atr_change < 0:
                    min_decr = float(config.get(f"{direction}_ATR_DECREMENT_MIN_THRESHOLD", -999.0))
                    max_decr = float(config.get(f"{direction}_ATR_DECREMENT_MAX_THRESHOLD", 0.0))

                    if atr_change < min_decr or atr_change > max_decr:
                        self.terminal_log(
                            f"[X] {symbol} {direction}: ATR decrement {atr_change:+.6f} outside range [{min_decr:.6f}, {max_decr:.6f}]",
                            "WARNING",
                            critical=True,
                        )
                        return False
                    else:
                        self.terminal_log(
                            f"[OK] {symbol} {direction}: ATR decrement {atr_change:+.6f} OK [{min_decr:.6f}, {max_decr:.6f}]",
                            "INFO",
                        )

            return True

        except Exception as e:
            self.terminal_log(f" {symbol}: ATR filter error: {str(e)}", "WARNING")
            return False  #  FIX: On error, BLOCK trade (Originals would not trade on error)

    def _validate_angle_filter(self, symbol, df, direction="LONG"):
        """Validate EMA angle filter - UNIVERSAL for all assets

        Calculates EMA slope angle and checks against min/max thresholds.
        Uses asset-specific scale factor (10.0 for metals, 10000.0 for forex).

        Returns:
            bool: True if angle passes filter (or filter disabled), False otherwise
        """
        if df is None or len(df) < 5:
            return True  # Not enough data, allow to pass

        try:
            config = self.strategy_configs.get(symbol, {})

            # Check if angle filter enabled
            filter_key = f"{direction}_USE_ANGLE_FILTER"
            if not to_bool(config.get(filter_key, "False")):
                return True  # Filter disabled

            # Calculate EMA confirm (1-period = close price)
            confirm_period = 1
            ema_confirm_series = df["close"].ewm(span=confirm_period, adjust=False).mean()

            if len(ema_confirm_series) < 4:
                return True  # Not enough data

            # Get scale factor (asset-specific)
            scale_factor = float(config.get(f"{direction}_ANGLE_SCALE_FACTOR", 10000.0))

            # Calculate angle over 1 bar (matching Backtrader original)
            # Original: (ema_confirm[0] - ema_confirm[-1]) * scale_factor
            current = ema_confirm_series.iloc[-1]
            previous = ema_confirm_series.iloc[-2]  # Fixed: was -4 (lookback=3), now -2 (1 bar back)

            rise = (current - previous) * scale_factor  # Fixed: removed division by lookback
            angle = math.atan(rise) * (180.0 / math.pi)  # rise/run where run=1

            # Get angle thresholds
            min_angle = float(config.get(f"{direction}_MIN_ANGLE", -999.0))
            max_angle = float(config.get(f"{direction}_MAX_ANGLE", 999.0))

            # Check range
            if angle < min_angle or angle > max_angle:
                self.terminal_log(
                    f"[X] {symbol} {direction}: Angle {angle:.2f}° outside range [{min_angle:.1f}°, {max_angle:.1f}°]",
                    "WARNING",
                    critical=True,
                )
                return False

            # Log angle value when passing (v1.2.1 enhancement)
            self.terminal_log(
                f"   📐 {symbol}: Angle={angle:.2f}° (range [{min_angle:.1f}°, {max_angle:.1f}°]) → ✅ PASS",
                "INFO",
                critical=True,
            )
            return True

        except Exception as e:
            self.terminal_log(f" {symbol}: Angle filter error: {str(e)}", "WARNING")
            return False  #  FIX: On error, BLOCK trade

    def _validate_price_filter(self, symbol, df, direction="LONG"):
        """Validate price vs filter EMA - UNIVERSAL for all assets

        Checks if current price is on the correct side of filter EMA.
        LONG: close > filter_EMA (uptrend)
        SHORT: close < filter_EMA (downtrend)

        Returns:
            bool: True if price passes filter (or filter disabled), False otherwise
        """
        if df is None or len(df) < 2:
            return True  # Not enough data, allow to pass

        try:
            config = self.strategy_configs.get(symbol, {})

            # Check if price filter enabled
            filter_key = f"{direction}_USE_PRICE_FILTER_EMA"
            if not to_bool(config.get(filter_key, "False")):
                return True  # Filter disabled

            # Get filter EMA period
            filter_period = to_int(config.get("ema_filter_price_length", config.get("Price Filter EMA Period", "70")))

            # Calculate filter EMA
            if len(df) < filter_period:
                return True  # Not enough data for filter EMA

            filter_ema = df["close"].ewm(span=filter_period, adjust=False).mean().iloc[-1]
            current_close = df["close"].iloc[-1]

            # Validate based on direction
            if direction == "LONG":
                if current_close <= filter_ema:
                    self.terminal_log(
                        f"[X] {symbol} LONG: Price {current_close:.5f} <= Filter EMA({filter_period}) {filter_ema:.5f}",
                        "WARNING",
                        critical=True,
                    )
                    return False
            elif direction == "SHORT":
                if current_close >= filter_ema:
                    self.terminal_log(
                        f"[X] {symbol} SHORT: Price {current_close:.5f} >= Filter EMA({filter_period}) {filter_ema:.5f}",
                        "WARNING",
                        critical=True,
                    )
                    return False

            return True

        except Exception as e:
            self.terminal_log(f" {symbol}: Price filter error: {str(e)}", "WARNING")
            return False  #  FIX: On error, BLOCK trade

    def _validate_candle_direction(self, symbol, df, direction="LONG"):
        """Validate previous candle direction - UNIVERSAL for all assets

        Checks if previous closed candle matches required direction.
        LONG: previous candle must be bullish (close > open)
        SHORT: previous candle must be bearish (close < open)

        Returns:
            bool: True if candle passes filter (or filter disabled), False otherwise
        """
        if df is None or len(df) < 2:
            return True  # Not enough data, allow to pass

        try:
            config = self.strategy_configs.get(symbol, {})

            # Check if candle direction filter enabled
            filter_key = f"{direction}_USE_CANDLE_DIRECTION_FILTER"
            if not to_bool(config.get(filter_key, "False")):
                return True  # Filter disabled

            # Get previous candle (Signal Candle)
            # df already has forming candle removed, so iloc[-1] is the last closed candle
            prev_close = df["close"].iloc[-1]
            prev_open = df["open"].iloc[-1]

            # Validate based on direction
            if direction == "LONG":
                if prev_close <= prev_open:
                    self.terminal_log(
                        f"[X] {symbol} LONG: Previous candle not bullish (C:{prev_close:.5f} <= O:{prev_open:.5f})",
                        "WARNING",
                        critical=True,
                    )
                    return False
            elif direction == "SHORT":
                if prev_close >= prev_open:
                    self.terminal_log(
                        f"[X] {symbol} SHORT: Previous candle not bearish (C:{prev_close:.5f} >= O:{prev_open:.5f})",
                        "WARNING",
                        critical=True,
                    )
                    return False

            return True

        except Exception as e:
            self.terminal_log(f" {symbol}: Candle direction filter error: {str(e)}", "WARNING")
            return False  #  FIX: On error, BLOCK trade

    def _validate_ema_ordering(self, symbol, ema_confirm, ema_fast, ema_medium, ema_slow, direction="LONG"):
        """Validate EMA ordering - UNIVERSAL for all assets

        Checks if EMAs are in proper order.
        LONG: confirm > fast > medium > slow (all EMAs ascending)
        SHORT: confirm < fast < medium < slow (all EMAs descending)

        Returns:
            bool: True if ordering passes filter (or filter disabled), False otherwise
        """
        try:
            config = self.strategy_configs.get(symbol, {})

            # Check if EMA ordering filter enabled
            filter_key = f"{direction}_USE_EMA_ORDER_CONDITION"
            if not to_bool(config.get(filter_key, "False")):
                return True  # Filter disabled

            # Validate based on direction
            if direction == "LONG":
                # Match original strategy: Confirm > Fast AND Confirm > Medium AND Confirm > Slow
                # (Not strict stacking like Confirm > Fast > Medium > Slow)
                if not (ema_confirm > ema_fast and ema_confirm > ema_medium and ema_confirm > ema_slow):
                    self.terminal_log(
                        f"[X] {symbol} LONG: EMA ordering failed (Confirm not above all others)",
                        "WARNING",
                        critical=True,
                    )
                    return False
                else:
                    self.terminal_log(f"[OK] {symbol} LONG: EMA ordering OK", "INFO")
            elif direction == "SHORT":
                # Match original strategy: Confirm < Fast AND Confirm < Medium AND Confirm < Slow
                if not (ema_confirm < ema_fast and ema_confirm < ema_medium and ema_confirm < ema_slow):
                    self.terminal_log(
                        f"[X] {symbol} SHORT: EMA ordering failed (Confirm not below all others)",
                        "WARNING",
                        critical=True,
                    )
                    return False
                else:
                    self.terminal_log(f"[OK] {symbol} SHORT: EMA ordering OK", "INFO")

            return True

        except Exception as e:
            self.terminal_log(f" {symbol}: EMA ordering filter error: {str(e)}", "WARNING")
            return False  #  FIX: On error, BLOCK trade

    def _validate_ema_position_filter(self, symbol, df, ema_fast, ema_medium, ema_slow, direction="LONG"):
        """Validate EMA position relative to price - UNIVERSAL for all assets

        Checks if EMAs are on the correct side of price.
        LONG: Price > Fast, Medium, Slow EMAs
        SHORT: Price < Fast, Medium, Slow EMAs

        Returns:
            bool: True if position passes filter (or filter disabled), False otherwise
        """
        if df is None or len(df) < 1:
            return True  # Not enough data, allow to pass

        try:
            config = self.strategy_configs.get(symbol, {})
            current_close = df["close"].iloc[-1]

            # Validate based on direction
            if direction == "LONG":
                # Check if filter enabled
                if not to_bool(config.get("LONG_USE_EMA_BELOW_PRICE_FILTER", "False")):
                    return True

                # Check if Price is ABOVE all EMAs
                if current_close > ema_fast and current_close > ema_medium and current_close > ema_slow:
                    self.terminal_log(f"[OK] {symbol} LONG: Price {current_close:.5f} > All EMAs", "INFO")
                    return True
                else:
                    self.terminal_log(
                        f"[X] {symbol} LONG: Price {current_close:.5f} not above all EMAs (F:{ema_fast:.5f}, M:{ema_medium:.5f}, S:{ema_slow:.5f})",
                        "WARNING",
                        critical=True,
                    )
                    return False

            elif direction == "SHORT":
                # Check if filter enabled
                if not to_bool(config.get("SHORT_USE_EMA_ABOVE_PRICE_FILTER", "False")):
                    return True

                # Check if Price is BELOW all EMAs
                if current_close < ema_fast and current_close < ema_medium and current_close < ema_slow:
                    self.terminal_log(f"[OK] {symbol} SHORT: Price {current_close:.5f} < All EMAs", "INFO")
                    return True
                else:
                    self.terminal_log(
                        f"[X] {symbol} SHORT: Price {current_close:.5f} not below all EMAs (F:{ema_fast:.5f}, M:{ema_medium:.5f}, S:{ema_slow:.5f})",
                        "WARNING",
                        critical=True,
                    )
                    return False

            return True

        except Exception as e:
            self.terminal_log(f" {symbol}: EMA position filter error: {str(e)}", "WARNING")
            return False  #  FIX: On error, BLOCK trade

    def _validate_time_filter(self, symbol, current_dt, direction):
        """Validate if current time is within allowed trading hours (UTC)

        Logic Layer:
        - Takes Broker Time (current_dt)
        - Converts to UTC by subtracting broker_utc_offset
        - Compares against Strategy UTC hours
        """
        config = self.strategy_configs.get(symbol, {})

        # Check if time filter is enabled
        use_time_filter = config.get("Use Time Range Filter", "False")
        if isinstance(use_time_filter, str):
            use_time_filter = use_time_filter.lower() in ("true", "1", "yes")

        if not use_time_filter:
            return True

        try:
            # 1. Get Broker Offset (Logic Layer)
            utc_offset = getattr(self, "broker_utc_offset", 1)

            # 2. Convert Broker Time to UTC (Strategy_Time_UTC = Broker_Time - Selected_Offset)
            # current_dt is the time from the broker (e.g. Market Watch time)
            strategy_time_utc = current_dt - timedelta(hours=utc_offset)

            # 3. Get allowed hours (UTC)
            start_hour = int(config.get("Entry Start Hour (UTC)", 0))
            start_min = int(config.get("Entry Start Minute", 0))
            end_hour = int(config.get("Entry End Hour (UTC)", 0))
            end_min = int(config.get("Entry End Minute", 0))

            # 4. Convert everything to minutes for easier comparison
            current_minutes = strategy_time_utc.hour * 60 + strategy_time_utc.minute
            start_minutes = start_hour * 60 + start_min
            end_minutes = end_hour * 60 + end_min

            # Handle overnight ranges (e.g. 22:00 to 02:00)
            if start_minutes > end_minutes:
                # Overnight: Allowed if AFTER start OR BEFORE end
                is_allowed = current_minutes >= start_minutes or current_minutes <= end_minutes
            else:
                # Normal: Allowed if AFTER start AND BEFORE end
                is_allowed = start_minutes <= current_minutes <= end_minutes

            if not is_allowed:
                self.terminal_log(
                    f"[T] {symbol}: Outside trading hours (UTC). Current UTC: {strategy_time_utc.strftime('%H:%M')} | Allowed: {start_hour:02d}:{start_min:02d}-{end_hour:02d}:{end_min:02d}",
                    "WARNING",
                    critical=False,
                )
                return False

            return True

        except Exception as e:
            self.terminal_log(f"[X] Time filter error: {str(e)}", "ERROR", critical=True)
            return True  # Fail safe: allow trade if filter fails

    def _is_in_trading_time_range(self, dt, config):
        """Check if current time is within trading hours (matching original strategy)"""
        use_filter = config.get("USE_TIME_RANGE_FILTER", "True")
        if isinstance(use_filter, str):
            use_filter = use_filter.lower() in ("true", "1", "yes")

        if not use_filter:
            return True  # No filter active

        # Get time range parameters
        start_hour = int(config.get("ENTRY_START_HOUR", 0))
        start_minute = int(config.get("ENTRY_START_MINUTE", 0))
        end_hour = int(config.get("ENTRY_END_HOUR", 23))
        end_minute = int(config.get("ENTRY_END_MINUTE", 59))

        # Read UTC offset from config file (set by GUI)
        # FIX: Use cached self.broker_utc_offset instead of re-reading file
        # This ensures we use the correct offset even if file access fails
        utc_offset = getattr(self, "broker_utc_offset", 1)

        # Convert broker time (Madrid UTC+1/UTC+2) to UTC
        utc_hour = (dt.hour - utc_offset) % 24

        # Convert to minutes for comparison
        current_time_minutes = utc_hour * 60 + dt.minute
        start_time_minutes = start_hour * 60 + start_minute
        end_time_minutes = end_hour * 60 + end_minute

        if start_time_minutes <= end_time_minutes:
            # Normal range (e.g., 09:00-17:00)
            return start_time_minutes <= current_time_minutes <= end_time_minutes
        else:
            # Overnight range (e.g., 23:00-02:00)
            return current_time_minutes >= start_time_minutes or current_time_minutes <= end_time_minutes
