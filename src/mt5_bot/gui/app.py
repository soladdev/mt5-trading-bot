"""Application window: combines the bot's parts and owns their shared state."""

import logging
import threading
import tkinter as tk
from datetime import datetime

from mt5_bot import __version__
from mt5_bot.dependencies import DEPENDENCIES_AVAILABLE, MATPLOTLIB_AVAILABLE
from mt5_bot.gui.charts import ChartMixin
from mt5_bot.gui.displays import DisplayMixin
from mt5_bot.gui.layout import LayoutMixin
from mt5_bot.gui.terminal import TerminalMixin
from mt5_bot.strategy.config import ConfigMixin
from mt5_bot.strategy.filters import FilterMixin
from mt5_bot.strategy.signals import SignalMixin
from mt5_bot.strategy.state_machine import StateMachineMixin
from mt5_bot.trading.connection import ConnectionMixin
from mt5_bot.trading.execution import ExecutionMixin
from mt5_bot.trading.monitor import MonitorMixin
from mt5_bot.trading.state_store import StateStoreMixin


class TradingMonitorApp(
    LayoutMixin,
    ChartMixin,
    DisplayMixin,
    TerminalMixin,
    ConfigMixin,
    SignalMixin,
    FilterMixin,
    StateMachineMixin,
    ConnectionMixin,
    ExecutionMixin,
    MonitorMixin,
    StateStoreMixin,
):
    """Main window of the trading bot.

    Each mixin holds one area of behaviour. They share the attributes that
    ``__init__`` creates below; no mixin defines state of its own.
    """

    def __init__(self, root: tk.Tk):
        self.root = root
        self.root.title(f"Advanced MT5 Monitor v{__version__} - Strategy Phase Tracker")
        self.root.geometry("1600x1000")

        # Per-symbol data, keyed by symbol name
        self.strategy_states = {}
        self.strategy_configs = {}
        self.chart_data = {}
        self.config_errors = {}

        # Connection and monitoring
        self.mt5_connected = False
        self.monitoring_active = False
        self.reconnect_attempts = 0
        self.monitor_thread = None
        self.stop_event = threading.Event()

        # Symbol -> first candle seen after Start. Crossovers up to it are ignored.
        # Broker time, so the PC's clock and time zone do not matter.
        self.first_candle_seen = {}

        # Hourly activity summary
        self.last_hourly_summary = datetime.now()
        self.hourly_events = {
            "crossovers": 0,
            "armed_transitions": 0,
            "pullbacks_detected": 0,
            "windows_opened": 0,
            "breakouts": 0,
            "invalidations": 0,
            "trades_executed": 0,
        }
        self._in_hourly_summary = False

        self.setup_logging()
        self.broker_utc_offset = self.load_utc_offset_from_config()
        self.setup_gui()
        self.initialize_mt5_connection()
        self.load_strategy_configurations()
        self.root.protocol("WM_DELETE_WINDOW", self.on_closing)

    def on_closing(self):
        """Save state, disconnect and close the window."""
        try:
            if self.monitoring_active:
                self.stop_monitoring()
            if self.mt5_connected:
                self.disconnect_mt5()
            self.terminal_log(" Application closing...", "NORMAL")
        except Exception as e:
            self.logger.error(f"Error during shutdown: {e}")
        finally:
            self.root.quit()
            self.root.destroy()


def main():
    """Start the application."""
    if not DEPENDENCIES_AVAILABLE:
        print("[X] ERROR: Required dependencies not found!")
        print("Please install: pip install -r requirements.txt")
        return
    if not MATPLOTLIB_AVAILABLE:
        print("WARNING: matplotlib not found, continuing without charts.")

    try:
        root = tk.Tk()
        TradingMonitorApp(root)
        root.mainloop()
    except Exception:
        logging.getLogger(__name__).exception("The application stopped because of an error")
        raise
