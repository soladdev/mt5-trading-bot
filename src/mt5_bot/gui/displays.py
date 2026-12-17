"""Tables and text panels that show strategy state."""

import tkinter as tk

from mt5_bot.dependencies import MATPLOTLIB_AVAILABLE


class DisplayMixin:
    """Tables and text panels that show strategy state."""

    def update_strategy_displays(self):
        """Update all strategy-related displays"""
        self.update_phases_tree()
        self.update_indicators_display()
        self.update_window_markers()

    def update_phases_tree(self):
        """Update the strategy phases tree"""
        # Clear existing items
        for item in self.phases_tree.get_children():
            self.phases_tree.delete(item)

        # Add current strategy states
        for symbol, state in self.strategy_states.items():
            # Get display-friendly values
            entry_state = state.get("entry_state", "SCANNING")
            phase_display = state.get("phase", "NORMAL")
            armed_dir = state.get("armed_direction", None)
            direction_display = armed_dir if armed_dir else "None"
            pullback_count = state.get("pullback_candle_count", 0)
            window_active = state.get("window_active", False)

            values = (
                symbol,
                phase_display,
                direction_display,
                pullback_count,
                "Yes" if window_active else "No",
                state["last_update"].strftime("%H:%M:%S"),
            )

            item = self.phases_tree.insert("", tk.END, values=values)

            # Color code based on entry state
            if entry_state in ["ARMED_LONG", "ARMED_SHORT"]:
                self.phases_tree.set(item, "Phase", f" {phase_display}")
            elif entry_state == "WINDOW_OPEN":
                self.phases_tree.set(item, "Phase", f" {phase_display}")
            else:  # SCANNING
                self.phases_tree.set(item, "Phase", f" {phase_display}")

    def update_indicators_display(self):
        """Update the indicators display for selected symbol"""
        symbol = self.symbol_var.get()
        if not symbol or symbol not in self.strategy_states:
            return

        indicators = self.strategy_states[symbol].get("indicators", {})
        config = self.strategy_configs.get(symbol, {})

        if not indicators:
            return

        # Format comprehensive indicators display
        display_text = f"=== {symbol} Technical Indicators & Configuration ===\n\n"

        try:
            display_text += " CURRENT MARKET DATA\n"

            # Get symbol precision for dynamic formatting
            state = self.strategy_states.get(symbol, {})
            digits = state.get("digits", 5)  # Default to 5 if not found

            # Safe formatting for price
            current_price = indicators.get("current_price", "N/A")
            if isinstance(current_price, (int, float)):
                display_text += f"Current Price: {current_price:.{digits}f}\n"
            else:
                display_text += f"Current Price: {current_price}\n"
            display_text += f"Trend Direction: {indicators.get('trend', 'N/A')}\n\n"

            display_text += " EMA INDICATORS (Asset-Specific - ALL 5 EMAs)\n"

            # Safe formatting for ALL EMAs (including Confirm EMA)
            # 1. Confirm EMA (CRITICAL for crossover detection)
            ema_confirm = indicators.get("ema_confirm", "N/A")
            if isinstance(ema_confirm, (int, float)):
                display_text += f"Confirm EMA (1):     {ema_confirm:.{digits}f}   Crossover Signal\n"
            else:
                display_text += f"Confirm EMA (1):     {ema_confirm}   Crossover Signal\n"

            # 2. Fast EMA
            ema_fast = indicators.get("ema_fast", "N/A")
            if isinstance(ema_fast, (int, float)):
                display_text += f"Fast EMA ({indicators.get('ema_fast_period', '?')}):       {ema_fast:.{digits}f}\n"
            else:
                display_text += f"Fast EMA ({indicators.get('ema_fast_period', '?')}):       {ema_fast}\n"

            # 3. Medium EMA
            ema_medium = indicators.get("ema_medium", "N/A")
            if isinstance(ema_medium, (int, float)):
                display_text += (
                    f"Medium EMA ({indicators.get('ema_medium_period', '?')}):     {ema_medium:.{digits}f}\n"
                )
            else:
                display_text += f"Medium EMA ({indicators.get('ema_medium_period', '?')}):     {ema_medium}\n"

            # 4. Slow EMA
            ema_slow = indicators.get("ema_slow", "N/A")
            if isinstance(ema_slow, (int, float)):
                display_text += f"Slow EMA ({indicators.get('ema_slow_period', '?')}):       {ema_slow:.{digits}f}\n"
            else:
                display_text += f"Slow EMA ({indicators.get('ema_slow_period', '?')}):       {ema_slow}\n"

            # 5. Filter EMA (trend filter)
            ema_filter = indicators.get("ema_filter", "N/A")
            if isinstance(ema_filter, (int, float)):
                display_text += f"Filter EMA ({indicators.get('ema_filter_period', '?')}):     {ema_filter:.{digits}f}   Trend Filter\n\n"
            else:
                display_text += (
                    f"Filter EMA ({indicators.get('ema_filter_period', '?')}):     {ema_filter}   Trend Filter\n\n"
                )

            display_text += " ATR & RISK MANAGEMENT\n"

            # Safe formatting for ATR and levels
            atr = indicators.get("atr", "N/A")
            if isinstance(atr, (int, float)):
                display_text += f"ATR ({indicators.get('atr_period', '?')}): {atr:.{digits + 1}f}\n"  # ATR with extra digit for precision
            else:
                display_text += f"ATR ({indicators.get('atr_period', '?')}): {atr}\n"

            sl_level = indicators.get("sl_level", "N/A")
            if isinstance(sl_level, (int, float)):
                display_text += (
                    f"Stop Loss Level: {sl_level:.{digits}f} (ATR x {indicators.get('sl_multiplier', '?')})\n"
                )
            else:
                display_text += f"Stop Loss Level: {sl_level} (ATR x {indicators.get('sl_multiplier', '?')})\n"

            tp_level = indicators.get("tp_level", "N/A")
            if isinstance(tp_level, (int, float)):
                display_text += (
                    f"Take Profit Level: {tp_level:.{digits}f} (ATR x {indicators.get('tp_multiplier', '?')})\n"
                )
            else:
                display_text += f"Take Profit Level: {tp_level} (ATR x {indicators.get('tp_multiplier', '?')})\n"

            # Safe risk:reward calculation
            risk_reward = 0
            sl_mult = indicators.get("sl_multiplier")
            tp_mult = indicators.get("tp_multiplier")
            if (
                sl_mult
                and tp_mult
                and isinstance(sl_mult, (int, float))
                and isinstance(tp_mult, (int, float))
                and sl_mult != 0
            ):
                risk_reward = tp_mult / sl_mult
                display_text += f"Risk:Reward Ratio: 1:{risk_reward:.2f}\n\n"
            else:
                display_text += "Risk:Reward Ratio: Not available\n\n"

            display_text += " ENTRY SCHEDULE\n"
            use_time_filter = config.get("Use Time Range Filter", "False")
            if "True" in str(use_time_filter):
                start_hour = config.get("Entry Start Hour (UTC)", "N/A")
                start_min = config.get("Entry Start Minute", "0")
                end_hour = config.get("Entry End Hour (UTC)", "N/A")
                end_min = config.get("Entry End Minute", "0")
                display_text += "Time Filter: ENABLED\n"
                display_text += f"Entry Window: {start_hour}:{start_min} - {end_hour}:{end_min} UTC\n"
            else:
                display_text += "Time Filter: DISABLED (24/7 trading)\n"
            display_text += "\n"

            display_text += " PULLBACK ENTRY SYSTEM\n"
            use_pullback = config.get("Use Pullback Entry System", "False")
            if "True" in str(use_pullback):
                max_candles = config.get("Max Pullback Candles", "N/A")
                window_periods = config.get("Entry Window Periods", "N/A")
                window_offset = config.get("Window Offset Multiplier", "N/A")
                display_text += "Pullback System: ENABLED\n"
                display_text += f"Max Pullback Candles: {max_candles}\n"
                display_text += f"Entry Window Periods: {window_periods}\n"
                display_text += f"Window Offset Multiplier: {window_offset}\n"
            else:
                display_text += "Pullback System: DISABLED (Direct entries)\n"
            display_text += "\n"

            display_text += " ENTRY FILTERS\n"
            # ATR Filter
            use_atr_filter = config.get("Use ATR Volatility Filter", "False")
            if "True" in str(use_atr_filter):
                min_atr = config.get("ATR Min Threshold", "N/A")
                max_atr = config.get("ATR Max Threshold", "N/A")
                display_text += f"LONG ATR Filter: ENABLED ({min_atr} - {max_atr})\n"
            else:
                display_text += "LONG ATR Filter: DISABLED\n"

            use_short_atr_filter = config.get("Short Use ATR Volatility Filter", "False")
            if "True" in str(use_short_atr_filter):
                min_atr = config.get("Short ATR Min Threshold", "N/A")
                max_atr = config.get("Short ATR Max Threshold", "N/A")
                display_text += f"SHORT ATR Filter: ENABLED ({min_atr} - {max_atr})\n"
            else:
                display_text += "SHORT ATR Filter: DISABLED\n"

            # Angle Filter
            use_angle_filter = config.get("Use EMA Angle Filter", "False")
            if "True" in str(use_angle_filter):
                min_angle = config.get("Min EMA Angle (degrees)", "N/A")
                max_angle = config.get("Max EMA Angle (degrees)", "N/A")
                display_text += f"LONG Angle Filter: ENABLED ({min_angle} deg - {max_angle} deg)\n"
            else:
                display_text += "LONG Angle Filter: DISABLED\n"

            use_short_angle_filter = config.get("Short Use EMA Angle Filter", "False")
            if "True" in str(use_short_angle_filter):
                min_angle = config.get("Short Min EMA Angle (degrees)", "N/A")
                max_angle = config.get("Short Max EMA Angle (degrees)", "N/A")
                display_text += f"SHORT Angle Filter: ENABLED ({min_angle} deg - {max_angle} deg)\n"
            else:
                display_text += "SHORT Angle Filter: DISABLED\n"

            # Price Filter
            use_price_filter = config.get("Use Price Filter EMA", "False")
            display_text += f"LONG Price Filter: {'ENABLED' if 'True' in str(use_price_filter) else 'DISABLED'}\n"

            use_short_price_filter = config.get("Short Use Price Filter EMA", "False")
            display_text += (
                f"SHORT Price Filter: {'ENABLED' if 'True' in str(use_short_price_filter) else 'DISABLED'}\n"
            )

            # EMA Position Filter
            use_ema_pos_filter = config.get("Use EMA Below Price Filter", "False")
            display_text += (
                f"LONG EMA Position Filter: {'ENABLED' if 'True' in str(use_ema_pos_filter) else 'DISABLED'}\n"
            )

            use_short_ema_pos_filter = config.get("Short Use EMA Above Price Filter", "False")
            display_text += (
                f"SHORT EMA Position Filter: {'ENABLED' if 'True' in str(use_short_ema_pos_filter) else 'DISABLED'}\n"
            )

            display_text += "\n"

            # Strategy state info
            state = self.strategy_states[symbol]
            display_text += " CURRENT STRATEGY STATE\n"
            display_text += f"Phase: {state['phase']}\n"
            display_text += f"Armed Direction: {state.get('armed_direction', 'None')}\n"
            display_text += f"Pullback Count: {state.get('pullback_candle_count', 0)}\n"
            display_text += f"Window Active: {state.get('window_active', False)}\n"
            display_text += f"Last Update: {state['last_update'].strftime('%H:%M:%S')}\n"

        except Exception as e:
            display_text += f"Error displaying indicators: {str(e)}\n"

        # Update display
        self.indicators_text.delete(1.0, tk.END)
        self.indicators_text.insert(1.0, display_text)

    def update_window_markers(self):
        """Update the window markers display"""
        # Clear existing items
        for item in self.markers_tree.get_children():
            self.markers_tree.delete(item)

        # Add window markers for strategies in WINDOW_OPEN state
        for symbol, state in self.strategy_states.items():
            entry_state = state.get("entry_state", "SCANNING")

            if entry_state == "WINDOW_OPEN" and state.get("window_active", False):
                armed_direction = state.get("armed_direction", "Unknown")
                window_start = state.get("window_bar_start", "None")
                window_end = state.get("window_expiry_bar", "None")

                # Show breakout levels (top/bottom limits)
                window_top = state.get("window_top_limit")
                window_bottom = state.get("window_bottom_limit")
                digits = state.get("digits", 5)  # Get symbol precision

                if armed_direction == "LONG":
                    # LONG breakout = price breaks above top limit
                    breakout_str = f"{window_top:.{digits}f}" if window_top else "None"
                else:
                    # SHORT breakout = price breaks below bottom limit
                    breakout_str = f"{window_bottom:.{digits}f}" if window_bottom else "None"

                values = (
                    symbol,
                    armed_direction,
                    str(window_start) if window_start else "None",
                    str(window_end) if window_end else "None",
                    breakout_str,
                    "ACTIVE",
                )

                self.markers_tree.insert("", tk.END, values=values)

    def on_strategy_phase_select(self, event):
        """Handle strategy phase selection"""
        selection = self.phases_tree.selection()
        if not selection:
            return

        item = self.phases_tree.item(selection[0])
        symbol = item["values"][0]

        # Update symbol selector
        self.symbol_var.set(symbol)
        self.on_symbol_config_select(None)

        # Update chart symbol
        self.chart_symbol_var.set(symbol)
        if MATPLOTLIB_AVAILABLE:
            self.refresh_chart()

    def on_symbol_config_select(self, event):
        """Handle symbol configuration selection"""
        symbol = self.symbol_var.get()
        if not symbol or symbol not in self.strategy_configs:
            return

        config = self.strategy_configs[symbol]

        # Format configuration display
        config_text = f"=== {symbol} Strategy Configuration ===\n\n"

        if "error" in config:
            config_text += f"Error: {config['error']}\n"
        else:
            for param, value in config.items():
                config_text += f"{param}: {value}\n"

        # Update configuration display
        self.config_text.delete(1.0, tk.END)
        self.config_text.insert(1.0, config_text)

        # Update indicators display
        self.update_indicators_display()
