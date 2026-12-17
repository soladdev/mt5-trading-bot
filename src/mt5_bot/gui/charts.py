"""Live candlestick chart."""

import tkinter as tk
from datetime import timedelta
from tkinter import ttk

from mt5_bot.dependencies import (
    MATPLOTLIB_AVAILABLE,
    Figure,
    FigureCanvasTkAgg,
    NavigationToolbar2Tk,
    PatchCollection,
    Rectangle,
    mdates,
    np,
    pd,
)
from mt5_bot.settings import SYMBOLS
from mt5_bot.strategy.indicators import ema, ema_periods
from mt5_bot.strategy.values import to_bool, to_float, to_int


class ChartMixin:
    """Live candlestick chart."""

    def create_charts_tab(self):
        """Create the live charts tab"""
        charts_frame = ttk.Frame(self.right_notebook)
        self.right_notebook.add(charts_frame, text=" Live Charts")

        # Chart controls
        control_frame = ttk.Frame(charts_frame)
        control_frame.pack(fill=tk.X, pady=(0, 5))

        ttk.Label(control_frame, text="Chart Symbol:").pack(side=tk.LEFT)
        self.chart_symbol_var = tk.StringVar(value="EURUSD")
        chart_symbol_combo = ttk.Combobox(
            control_frame, textvariable=self.chart_symbol_var, values=SYMBOLS, state="readonly", width=10
        )
        chart_symbol_combo.pack(side=tk.LEFT, padx=(5, 10))
        chart_symbol_combo.bind("<<ComboboxSelected>>", self.on_chart_symbol_change)

        ttk.Button(control_frame, text="Refresh Chart", command=self.refresh_chart).pack(side=tk.LEFT)

        # Chart display
        self.setup_chart(charts_frame)

    def create_no_charts_tab(self):
        """Create a tab explaining chart requirements"""
        no_charts_frame = ttk.Frame(self.right_notebook)
        self.right_notebook.add(no_charts_frame, text=" Charts (Unavailable)")

        info_label = ttk.Label(
            no_charts_frame,
            text="Charts require matplotlib and mplfinance libraries.\n\n"
            "Install with: pip install matplotlib mplfinance\n\n"
            "Strategy monitoring and configuration viewing are still available.",
            justify=tk.CENTER,
            font=("Arial", 11),
        )
        info_label.pack(expand=True)

    def setup_chart(self, parent):
        """Setup matplotlib chart with standard navigation toolbar"""
        if not MATPLOTLIB_AVAILABLE or Figure is None or FigureCanvasTkAgg is None:
            return

        # Create figure and axis
        self.fig = Figure(figsize=(12, 8), dpi=100)
        self.ax = self.fig.add_subplot(111)

        # Create canvas
        self.canvas = FigureCanvasTkAgg(self.fig, parent)

        # Add standard Matplotlib navigation toolbar BEFORE packing canvas
        # This provides: Home, Back, Forward, Pan, Zoom, Configure, Save
        if NavigationToolbar2Tk is not None:
            self.toolbar = NavigationToolbar2Tk(self.canvas, parent)
            self.toolbar.update()
            self.toolbar.pack(side=tk.TOP, fill=tk.X)

        # Pack canvas AFTER toolbar so toolbar appears on top
        self.canvas.get_tk_widget().pack(side=tk.TOP, fill=tk.BOTH, expand=True)

        # Initialize empty chart
        self.ax.set_title("Live Chart - Select Symbol")
        self.ax.set_xlabel("Time")
        self.ax.set_ylabel("Price")
        self.fig.tight_layout()

    def refresh_chart(self):
        """Redraw the chart for the selected symbol."""
        if not MATPLOTLIB_AVAILABLE or pd is None:
            return
        symbol = self.chart_symbol_var.get()
        if symbol not in self.chart_data:
            self.terminal_log(f" No chart data available for {symbol}", "ERROR")
            return
        try:
            state = self.strategy_states[symbol]
            config = self.strategy_configs.get(symbol, {})
            indicators = self.chart_data[symbol]["indicators"]
            df = self.chart_data[symbol]["df"].copy()
            df["time"] -= timedelta(hours=self.broker_utc_offset)  # broker time to UTC

            self.ax.clear()
            self.plot_candlesticks(self.ax, df)
            self._plot_emas(df, config)
            self._plot_state(df, state, indicators)
            self._plot_exit_levels(df, config, indicators)

            self.ax.set_title(f"{symbol} - Live Candlestick Chart with ATR SL/TP (Phase: {state['phase']})")
            self.ax.set_xlabel("Time (UTC)")
            self.ax.set_ylabel("Price")
            self.ax.legend(loc="upper left", fontsize=7, ncol=2)
            self.ax.grid(True, alpha=0.3)
            self.ax.xaxis_date()
            self.ax.xaxis.set_major_formatter(mdates.DateFormatter("%H:%M"))
            self.ax.tick_params(axis="x", rotation=45, labelsize=8)
            low, high = df["low"].min(), df["high"].max()
            margin = (high - low) * 0.02
            self.ax.set_ylim(low - margin, high + margin)
            self.fig.tight_layout()
            self.canvas.draw_idle()
            self.terminal_log(f" Candlestick chart refreshed for {symbol} (Phase: {state['phase']})", "NORMAL")
        except Exception as e:
            self.terminal_log(f"[X] Chart refresh error: {e}", "ERROR")

    def plot_candlesticks(self, ax, df):
        """Draw all candles as two collections, which is much faster than one by one."""
        times = mdates.date2num(df["time"])
        width = (times[1] - times[0] if len(times) > 1 else 5 / (60 * 24)) * 0.8
        is_up = (df["close"] >= df["open"]).to_numpy()
        edges = np.where(is_up, "darkgreen", "darkred")
        bottoms = df[["open", "close"]].min(axis=1)
        heights = (df["close"] - df["open"]).abs()

        ax.vlines(times, df["low"], df["high"], colors=edges, linewidth=0.8)
        bodies = [
            Rectangle((time - width / 2, bottom), width, height)
            for time, bottom, height in zip(times, bottoms, heights)
        ]
        ax.add_collection(
            PatchCollection(
                bodies,
                facecolors=np.where(is_up, "green", "red"),
                edgecolors=edges,
                alpha=0.8,
                linewidth=0.5,
            )
        )

    def _plot_emas(self, df, config):
        """Draw each EMA from the point where enough candles make it stable."""
        periods = ema_periods(config)
        lines = (
            ("Confirm", to_int(config.get("ema_confirm_length", "1")), "cyan", 0.9, 2),
            ("Fast", periods.fast, "red", 0.8, 1.5),
            ("Medium", periods.medium, "orange", 0.8, 1.5),
            ("Slow", periods.slow, "green", 0.8, 1.5),
            ("Filter", periods.filter, "purple", 0.7, 1.5),
        )
        for name, period, colour, alpha, width in lines:
            stable_from = period * 3
            if len(df) >= stable_from:
                self.ax.plot(
                    df["time"].iloc[stable_from:],
                    ema(df["close"], period).iloc[stable_from:],
                    label=f"EMA {name} ({period})",
                    color=colour,
                    alpha=alpha,
                    linewidth=width,
                )

    def _plot_state(self, df, state, indicators):
        """Mark the strategy state: a band at the current price and any window limits."""
        entry_state = state["entry_state"]
        price = indicators.get("current_price", df["close"].iloc[-1])
        colour = "lightgray"
        if entry_state.startswith("ARMED"):
            colour = "yellow"
            self.ax.text(
                0.02,
                0.75,
                f"Pullback Count: {state.get('pullback_candle_count', 0)}",
                transform=self.ax.transAxes,
                fontsize=10,
                bbox={"boxstyle": "round,pad=0.3", "facecolor": "yellow", "alpha": 0.7},
                verticalalignment="top",
            )
        elif entry_state == "WINDOW_OPEN":
            colour = "orange"
            side = "top" if state.get("armed_direction") == "LONG" else "bottom"
            level = state.get(f"window_{side}_limit")
            if level is not None:
                self.ax.axhline(level, color="red", linestyle="--", alpha=0.8, label=f"Breakout Level: {level:.5f}")
        self.ax.axhspan(price * 0.9999, price * 1.0001, color=colour, alpha=0.3, label=f"Phase: {state['phase']}")

    def _plot_exit_levels(self, df, config, indicators):
        """Draw where the stop loss and take profit would be for an entry now."""
        atr = indicators.get("atr")
        if not atr or atr <= 0:
            return
        price = indicators.get("current_price", df["close"].iloc[-1])
        sides = [("LONG", 1, "green", "lime")]
        if to_bool(config.get("ENABLE_SHORT_TRADES", "False")):
            sides.append(("SHORT", -1, "red", "darkred"))

        summary = [f"ATR: {atr:.6f}"]
        for side, sign, sl_colour, tp_colour in sides:
            sl_multiplier = to_float(config.get(f"{side.lower()}_atr_sl_multiplier", "4.5"))
            tp_multiplier = to_float(config.get(f"{side.lower()}_atr_tp_multiplier", "6.5"))
            for label, level, colour in (
                ("SL", price - sign * atr * sl_multiplier, sl_colour),
                ("TP", price + sign * atr * tp_multiplier, tp_colour),
            ):
                self.ax.axhline(
                    level, color=colour, linestyle=":", alpha=0.5, linewidth=1.5, label=f"{side} {label}: {level:.5f}"
                )
            summary.append(f"{side}: SL={sl_multiplier:.1f}x TP={tp_multiplier:.1f}x")
        self.ax.text(
            0.98,
            0.02,
            "\n".join(summary),
            transform=self.ax.transAxes,
            fontsize=8,
            bbox={"boxstyle": "round,pad=0.5", "facecolor": "lightblue", "alpha": 0.7},
            verticalalignment="bottom",
            horizontalalignment="right",
        )

    def on_chart_symbol_change(self, event):
        """Handle chart symbol change"""
        if MATPLOTLIB_AVAILABLE:
            self.refresh_chart()
