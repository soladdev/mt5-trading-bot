"""Logging to file and to the on-screen terminal."""

import logging
import sys
import tkinter as tk
from datetime import datetime
from tkinter import messagebox

from mt5_bot.paths import log_dir

LOG_FILE_NAME = "mt5_advanced_monitor.log"
MAX_TERMINAL_LINES = 1000

# Messages counted in the hourly summary. The first match wins.
_HOURLY_EVENTS = (
    (("CROSSED ABOVE", "CROSSED BELOW"), "crossovers"),
    (("CROSSOVER - State: SCANNING -> ARMED",), "armed_transitions"),
    (("Pullback CONFIRMED",), "pullbacks_detected"),
    (("Window OPENED",), "windows_opened"),
    (("BREAKOUT detected",), "breakouts"),
    (("GLOBAL INVALIDATION",), "invalidations"),
    (("Order executed successfully",), "trades_executed"),
)

# Messages containing one of these are shown on screen even when not critical
_ALWAYS_SHOW = (
    "CROSSOVER",
    "CROSSED",
    "WAITING_PULLBACK",
    "WAITING_BREAKOUT",
    "ENTRY",
    "BREAKOUT DETECTED",
    "TRADE EXECUTED",
    "ERROR",
    "[X]",
)


class TerminalMixin:
    """Writes bot messages to the log file and the on-screen terminal."""

    def setup_logging(self):
        """Send log records to the console and to ``logs/``."""
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        handlers = [logging.FileHandler(log_dir() / LOG_FILE_NAME, encoding="utf-8")]
        if sys.stdout is not None:  # None in the windowed .exe
            handlers.append(logging.StreamHandler(sys.stdout))
        logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s", handlers=handlers)
        self.logger = logging.getLogger("mt5_bot")

    def terminal_log(self, message, level="NORMAL", critical=False):
        """Log a message, and show it on screen if it matters to the user.

        Errors, warnings, ``critical`` messages and those matching
        ``_ALWAYS_SHOW`` appear on screen. Everything goes to the log file.
        """
        if not self._in_hourly_summary:
            self._count_hourly_event(message)
            self.log_hourly_summary()

        if level == "ERROR":
            self.logger.error(message)
        elif level == "SUCCESS":
            self.logger.info(f"SUCCESS: {message}")
        else:
            self.logger.info(message)

        upper = message.upper()
        if critical or level in ("ERROR", "WARNING") or any(word in upper for word in _ALWAYS_SHOW):
            self._show_in_terminal(message, level)

    def _show_in_terminal(self, message, level):
        timestamp = datetime.now().strftime("%H:%M:%S.%f")[:-3]
        self.terminal_text.insert(tk.END, f"[{timestamp}] {message}\n", level)
        # "end-1c" is the last real position; tk.END is one line past it
        surplus = int(self.terminal_text.index("end-1c").split(".")[0]) - 1 - MAX_TERMINAL_LINES
        if surplus > 0:
            self.terminal_text.delete("1.0", f"{surplus + 1}.0")
        self.terminal_text.see(tk.END)

    def _count_hourly_event(self, message):
        for phrases, event in _HOURLY_EVENTS:
            if any(phrase in message for phrase in phrases):
                self.hourly_events[event] += 1
                return

    def log_phase_summary(self):
        """Log which symbols are in which state."""
        try:
            groups = {}
            for symbol, state in self.strategy_states.items():
                groups.setdefault(state.get("entry_state", "SCANNING"), []).append((symbol, state))

            lines = ["=" * 60, " STRATEGY PHASE SUMMARY - ALL ASSETS", "=" * 60]
            for entry_state, members in groups.items():
                lines.append(f" {entry_state} ({len(members)} assets):")
                for symbol, state in members:
                    indicators = state.get("indicators", {})
                    line = (
                        f"   {symbol}: {indicators.get('current_price', 0):.{state.get('digits', 5)}f}"
                        f" | {indicators.get('trend', 'N/A')}"
                    )
                    if entry_state.startswith("ARMED") or entry_state == "WINDOW_OPEN":
                        line += f" | Pullback: {state.get('pullback_candle_count', 0)}"
                    lines.append(line)
                lines.append("")
            lines.append(f"[T] Updated: {datetime.now().strftime('%H:%M:%S')}")
            lines.append("=" * 60)
            for line in lines:
                self.terminal_log(line, "NORMAL")
        except Exception as e:
            self.terminal_log(f"[X] Phase summary error: {e}", "ERROR")

    def log_hourly_summary(self):
        """Log hourly activity summary to reduce terminal clutter"""
        now = datetime.now()
        if (now - self.last_hourly_summary).total_seconds() >= 3600:  # Every hour
            # SET RECURSION GUARD: Prevent terminal_log from calling this again
            self._in_hourly_summary = True
            try:
                self.terminal_log("=" * 70, "INFO", critical=True)
                self.terminal_log(f" HOURLY SUMMARY ({now.strftime('%H:%M')})", "SUCCESS", critical=True)
                self.terminal_log(
                    f"    Crossovers: {self.hourly_events['crossovers']} |  Armed: {self.hourly_events['armed_transitions']} |  Pullbacks: {self.hourly_events['pullbacks_detected']}",
                    "INFO",
                    critical=True,
                )
                self.terminal_log(
                    f"    Windows: {self.hourly_events['windows_opened']} |  Breakouts: {self.hourly_events['breakouts']} |  Invalidations: {self.hourly_events['invalidations']} |  Trades: {self.hourly_events['trades_executed']}",
                    "INFO",
                    critical=True,
                )
                self.terminal_log("=" * 70, "INFO", critical=True)

                # Reset counters
                for key in self.hourly_events:
                    self.hourly_events[key] = 0
                self.last_hourly_summary = now
            finally:
                # CLEAR RECURSION GUARD: Always clear, even if error occurs
                self._in_hourly_summary = False

    def clear_terminal(self):
        """Clear the on-screen terminal."""
        self.terminal_text.delete("1.0", tk.END)
        self.terminal_log("Terminal cleared", "NORMAL", critical=True)

    def save_terminal_log(self):
        """Save the on-screen terminal to a text file in ``logs/``."""
        path = log_dir() / f"terminal_log_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
        try:
            path.write_text(self.terminal_text.get("1.0", tk.END), encoding="utf-8")
        except OSError as e:
            messagebox.showerror("Save Error", f"Failed to save: {e}")
            self.terminal_log(f"[X] Save error: {e}", "ERROR")
            return
        messagebox.showinfo("Save Complete", f"Terminal log saved to {path}")
        self.terminal_log(f"[OK] Terminal log saved to {path}", "SUCCESS", critical=True)
