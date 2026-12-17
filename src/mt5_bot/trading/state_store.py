"""Save and restore strategy state between restarts."""

import json
import os
from datetime import datetime
from pathlib import Path
from tkinter import messagebox

from mt5_bot.settings import STATE_FILE_NAME, STATE_MAX_AGE_MINUTES, VALID_ENTRY_STATES

# Rebuilt from market data after a restart
NOT_SAVED = {"indicators", "crossover_data", "signal_trigger_candle"}


class StateStoreMixin:
    """Save and restore strategy state between restarts."""

    def save_strategy_state(self):
        """Write every symbol's state to disk.

        The file is written under a temporary name and then swapped in, so a
        crash cannot leave a half-written file.
        """
        state_file = Path.cwd() / STATE_FILE_NAME
        temp_file = state_file.with_suffix(".tmp")
        try:
            saved = {
                symbol: {
                    key: value.isoformat() if isinstance(value, datetime) else value
                    for key, value in state.items()
                    if key not in NOT_SAVED
                }
                for symbol, state in self.strategy_states.items()
            }
            temp_file.write_text(json.dumps(saved, indent=4), encoding="utf-8")
            temp_file.replace(state_file)
        except Exception as e:
            self.terminal_log(f"[X] Failed to save strategy state: {e}", "ERROR")
            temp_file.unlink(missing_ok=True)

    def load_strategy_state(self):
        """PERSISTENCE: Load strategy state from JSON file with STALE CHECK

        Features:
        - Uses configurable STATE_MAX_AGE_MINUTES for expiry
        - Validates entry_state against VALID_ENTRY_STATES
        - Specific exception handling (no bare except)
        - Uses STATE_FILE_NAME constant
        """
        state_file = os.path.join(os.getcwd(), STATE_FILE_NAME)
        if not os.path.exists(state_file):
            self.terminal_log("[i] No previous state file found - Starting fresh", "INFO")
            return

        try:
            with open(state_file) as f:
                saved_state = json.load(f)

            loaded_count = 0
            expired_count = 0
            invalid_count = 0

            current_time = datetime.now()

            for symbol, s_data in saved_state.items():
                if symbol in self.strategy_states:
                    # Check age of data
                    last_update_str = s_data.get("last_update")
                    is_stale = False

                    if last_update_str:
                        try:
                            last_update = datetime.fromisoformat(last_update_str)
                            age_minutes = (current_time - last_update).total_seconds() / 60

                            if age_minutes > STATE_MAX_AGE_MINUTES:
                                is_stale = True
                                expired_count += 1
                                self.terminal_log(
                                    f" {symbol}: Memory is stale ({age_minutes:.0f} min old) - Discarding", "WARNING"
                                )
                        except (ValueError, TypeError):
                            is_stale = True  # If date parse fails, assume stale
                            self.terminal_log(f" {symbol}: Invalid date format in saved state - Discarding", "WARNING")
                    else:
                        is_stale = True  # No last_update = stale

                    if is_stale:
                        continue  # Skip loading this asset, leave as SCANNING

                    # Validate entry_state before loading
                    saved_entry_state = s_data.get("entry_state", "SCANNING")
                    if saved_entry_state not in VALID_ENTRY_STATES:
                        invalid_count += 1
                        self.terminal_log(
                            f" {symbol}: Invalid entry_state '{saved_entry_state}' - Resetting to SCANNING", "WARNING"
                        )
                        continue  # Skip loading, leave as SCANNING

                    # Restore critical state variables
                    target = self.strategy_states[symbol]

                    # Copy scalar values
                    keys_to_restore = [
                        "entry_state",
                        "phase",
                        "armed_direction",
                        "pullback_candle_count",
                        "window_active",
                        "window_bar_start",
                        "window_expiry_bar",
                        "window_top_limit",
                        "window_bottom_limit",
                        "current_bar",
                        "candle_sequence_counter",
                        "last_pullback_candle_high",
                        "last_pullback_candle_low",
                    ]

                    for k in keys_to_restore:
                        if k in s_data:
                            target[k] = s_data[k]

                    # Restore datetimes with specific exception handling
                    datetime_keys = [
                        "last_candle_time",
                        "last_pullback_check_candle",
                        "last_crossover_check_candle",
                        "armed_at_candle_time",
                    ]
                    for k in datetime_keys:
                        if k in s_data and s_data[k]:
                            try:
                                target[k] = datetime.fromisoformat(s_data[k])
                            except (ValueError, TypeError):
                                pass  # Leave as None if parse fails

                    loaded_count += 1

            if loaded_count > 0:
                self.terminal_log(f" RESTORED MEMORY: Loaded state for {loaded_count} assets", "SUCCESS", critical=True)
                if expired_count > 0:
                    self.terminal_log(
                        f" EXPIRED MEMORY: Discarded {expired_count} stale states (> {STATE_MAX_AGE_MINUTES} min)",
                        "WARNING",
                        critical=True,
                    )
                if invalid_count > 0:
                    self.terminal_log(
                        f" INVALID MEMORY: Reset {invalid_count} assets with invalid states", "WARNING", critical=True
                    )
                self.update_strategy_displays()
            else:
                self.terminal_log("[i] Memory found but all states were stale/expired - Starting fresh", "INFO")

        except json.JSONDecodeError as e:
            self.terminal_log(f"[X] Corrupted state file (invalid JSON): {str(e)}", "ERROR")
        except OSError as e:
            self.terminal_log(f"[X] Failed to read strategy state file: {str(e)}", "ERROR")
        except Exception as e:
            self.terminal_log(f"[X] Failed to load strategy state: {str(e)}", "ERROR")

    def reset_strategy_memory(self):
        """MANUAL RESET: Wipe memory file and reset all states"""
        if messagebox.askyesno(
            "Reset Memory",
            "Are you sure you want to wipe all strategy memory?\n\nThis will reset all assets to 'SCANNING' phase.",
        ):
            try:
                # 1. Delete the file (use STATE_FILE_NAME constant)
                state_file = os.path.join(os.getcwd(), STATE_FILE_NAME)
                if os.path.exists(state_file):
                    os.remove(state_file)

                # 2. Also remove temp file if it exists
                temp_file = os.path.splitext(state_file)[0] + ".tmp"
                if os.path.exists(temp_file):
                    os.remove(temp_file)

                # 3. Reset internal state
                for symbol in self.strategy_states:
                    self._reset_entry_state(symbol)

                # 4. Reset reconnect counter
                self.reconnect_attempts = 0

                self.update_strategy_displays()
                self.terminal_log(" MEMORY WIPED: All strategies reset to SCANNING", "WARNING", critical=True)
            except Exception as e:
                self.terminal_log(f"[X] Reset failed: {str(e)}", "ERROR")
