"""MetaTrader 5 connection handling."""

import time

from mt5_bot.dependencies import DEPENDENCIES_AVAILABLE, mt5
from mt5_bot.settings import DEMO_ONLY, MAX_RECONNECT_ATTEMPTS, RECONNECT_BACKOFF_SECONDS


def is_demo_account(account_info):
    """Return True only if MetaTrader 5 says this is a demo account."""
    return account_info is not None and account_info.trade_mode == mt5.ACCOUNT_TRADE_MODE_DEMO


def account_may_trade(account_info):
    """Return True if the safety lock allows orders on this account.

    An unknown account counts as real, so any doubt blocks trading.
    """
    return not DEMO_ONLY or is_demo_account(account_info)


class ConnectionMixin:
    """MetaTrader 5 connection handling."""

    def initialize_mt5_connection(self):
        """Initialize MetaTrader5 connection"""
        if not DEPENDENCIES_AVAILABLE or mt5 is None:
            self.terminal_log("[X] ERROR: Required dependencies not available", "ERROR")
            return False

        try:
            # Initialize MT5
            if not mt5.initialize():  # type: ignore
                self.terminal_log(f"[X] Failed to initialize MT5: {mt5.last_error()}", "ERROR")  # type: ignore
                return False

            # Get account info
            account_info = mt5.account_info()  # type: ignore
            if account_info is None:
                self.terminal_log("[X] Failed to get account info", "ERROR")
                mt5.shutdown()  # type: ignore
                return False

            self.mt5_connected = True
            self.connection_status_label.config(text="Connected", foreground="green")
            self.connect_button.config(text="Disconnect")

            self.terminal_log(f"[OK] Connected to MT5 - Account: {account_info.login}", "SUCCESS")
            if is_demo_account(account_info):
                self.terminal_log("[OK] Demo account - no real money at risk", "SUCCESS", critical=True)
            elif account_may_trade(account_info):
                self.terminal_log("[!] NOT A DEMO ACCOUNT - the bot will trade with real money", "ERROR", critical=True)
            else:
                self.terminal_log(
                    "[!] NOT A DEMO ACCOUNT - trading is locked (DEMO_ONLY in settings.py)", "ERROR", critical=True
                )

            return True

        except Exception as e:
            self.terminal_log(f"[X] Connection error: {str(e)}", "ERROR")
            return False

    def attempt_reconnect(self):
        """Attempt to re-establish MT5 connection after IPC failure

        Features:
        - Retry limit (MAX_RECONNECT_ATTEMPTS) to prevent infinite loops
        - Exponential backoff between retries
        - Resets counter on successful reconnection

        Returns:
            bool: True if reconnection successful, False otherwise
        """
        # Check retry limit
        if self.reconnect_attempts >= MAX_RECONNECT_ATTEMPTS:
            self.terminal_log(
                f"[X] Max reconnect attempts ({MAX_RECONNECT_ATTEMPTS}) reached - Manual intervention required",
                "ERROR",
                critical=True,
            )
            self.terminal_log("   Please check MT5 terminal and restart the bot", "ERROR", critical=True)
            return False

        self.reconnect_attempts += 1

        # Calculate backoff with exponential increase
        backoff = RECONNECT_BACKOFF_SECONDS * (2 ** (self.reconnect_attempts - 1))

        self.terminal_log(
            f" CONNECTION LOST: Reconnect attempt {self.reconnect_attempts}/{MAX_RECONNECT_ATTEMPTS} (backoff: {backoff}s)",
            "WARNING",
            critical=True,
        )

        try:
            # Force shutdown of existing connection
            if mt5:
                mt5.shutdown()
            time.sleep(backoff)

            # Attempt re-initialization
            if mt5.initialize():
                self.terminal_log("[OK] Reconnection successful - Resuming monitoring", "SUCCESS", critical=True)
                self.mt5_connected = True
                self.reconnect_attempts = 0  # Reset counter on success
                # Update GUI from main thread
                self.root.after(0, lambda: self.connection_status_label.config(text="Connected", foreground="green"))
                return True
            else:
                self.terminal_log(f"[X] Reconnection failed: {mt5.last_error()}", "ERROR", critical=True)
                return False
        except Exception as e:
            self.terminal_log(f"[X] Reconnection error: {str(e)}", "ERROR", critical=True)
            return False

    def toggle_connection(self):
        """Toggle MT5 connection"""
        if self.mt5_connected:
            self.disconnect_mt5()
        else:
            self.initialize_mt5_connection()

    def disconnect_mt5(self):
        """Disconnect from MT5"""
        if mt5:
            mt5.shutdown()  # type: ignore
        self.mt5_connected = False
        self.connection_status_label.config(text="Disconnected", foreground="red")
        self.connect_button.config(text="Connect")

        self.terminal_log(" Disconnected from MT5", "NORMAL")
