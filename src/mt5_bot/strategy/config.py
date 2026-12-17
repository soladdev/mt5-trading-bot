"""Load and validate per-symbol strategy settings."""

import json
import os
import re
from datetime import datetime
from pathlib import Path

from mt5_bot.dependencies import mt5
from mt5_bot.paths import resource_path
from mt5_bot.settings import (
    CONFIG_RETRY_INTERVAL,
    CRITICAL_PARAMS_CORE,
    CRITICAL_PARAMS_SHORT,
    SYMBOLS,
)
from mt5_bot.strategy.values import to_bool

# Settings read from each strategy file, with the label shown in the GUI.
CONFIG_PARAMS = {
    # EMA Parameters - Different per asset
    "ema_fast_length": "Fast EMA Period",
    "ema_medium_length": "Medium EMA Period",
    "ema_slow_length": "Slow EMA Period",
    "ema_confirm_length": "Confirmation EMA Period",
    "ema_filter_price_length": "Price Filter EMA Period",
    "ema_exit_length": "Exit EMA Period",
    # ATR Risk Management
    "atr_length": "ATR Period",
    "long_atr_sl_multiplier": "Long Stop Loss ATR Multiplier",
    "long_atr_tp_multiplier": "Long Take Profit ATR Multiplier",
    # ATR Filters
    "LONG_USE_ATR_FILTER": "Use ATR Volatility Filter",
    "LONG_ATR_MIN_THRESHOLD": "ATR Min Threshold",
    "LONG_ATR_MAX_THRESHOLD": "ATR Max Threshold",
    "LONG_USE_ATR_INCREMENT_FILTER": "Use ATR Increment Filter",
    "LONG_ATR_INCREMENT_MIN_THRESHOLD": "ATR Increment Min",
    "LONG_ATR_INCREMENT_MAX_THRESHOLD": "ATR Increment Max",
    "LONG_USE_ATR_DECREMENT_FILTER": "Use ATR Decrement Filter",
    "LONG_ATR_DECREMENT_MIN_THRESHOLD": "ATR Decrement Min",
    "LONG_ATR_DECREMENT_MAX_THRESHOLD": "ATR Decrement Max",
    # Entry Filters
    "LONG_USE_EMA_ORDER_CONDITION": "Use EMA Order Condition",
    "LONG_USE_PRICE_FILTER_EMA": "Use Price Filter EMA",
    "LONG_USE_CANDLE_DIRECTION_FILTER": "Use Candle Direction Filter",
    "LONG_USE_ANGLE_FILTER": "Use EMA Angle Filter",
    "LONG_MIN_ANGLE": "Min EMA Angle (degrees)",
    "LONG_MAX_ANGLE": "Max EMA Angle (degrees)",
    "LONG_ANGLE_SCALE_FACTOR": "Angle Scale Factor",
    "LONG_USE_EMA_BELOW_PRICE_FILTER": "Use EMA Below Price Filter",
    # SHORT ATR Filters
    "SHORT_USE_ATR_FILTER": "Short Use ATR Volatility Filter",
    "SHORT_ATR_MIN_THRESHOLD": "Short ATR Min Threshold",
    "SHORT_ATR_MAX_THRESHOLD": "Short ATR Max Threshold",
    "SHORT_USE_ATR_INCREMENT_FILTER": "Short Use ATR Increment Filter",
    "SHORT_ATR_INCREMENT_MIN_THRESHOLD": "Short ATR Increment Min",
    "SHORT_ATR_INCREMENT_MAX_THRESHOLD": "Short ATR Increment Max",
    "SHORT_USE_ATR_DECREMENT_FILTER": "Short Use ATR Decrement Filter",
    "SHORT_ATR_DECREMENT_MIN_THRESHOLD": "Short ATR Decrement Min",
    "SHORT_ATR_DECREMENT_MAX_THRESHOLD": "Short ATR Decrement Max",
    # SHORT Entry Filters
    "SHORT_USE_EMA_ORDER_CONDITION": "Short Use EMA Order Condition",
    "SHORT_USE_PRICE_FILTER_EMA": "Short Use Price Filter EMA",
    "SHORT_USE_CANDLE_DIRECTION_FILTER": "Short Use Candle Direction Filter",
    "SHORT_USE_ANGLE_FILTER": "Short Use EMA Angle Filter",
    "SHORT_MIN_ANGLE": "Short Min EMA Angle (degrees)",
    "SHORT_MAX_ANGLE": "Short Max EMA Angle (degrees)",
    "SHORT_ANGLE_SCALE_FACTOR": "Short Angle Scale Factor",
    "SHORT_USE_EMA_ABOVE_PRICE_FILTER": "Short Use EMA Above Price Filter",
    # Pullback Entry System
    "LONG_USE_PULLBACK_ENTRY": "Use Pullback Entry System",
    "LONG_PULLBACK_MAX_CANDLES": "Max Pullback Candles",
    "LONG_ENTRY_WINDOW_PERIODS": "Entry Window Periods",
    "SHORT_USE_PULLBACK_ENTRY": "Short Use Pullback Entry System",
    "SHORT_PULLBACK_MAX_CANDLES": "Short Max Pullback Candles",
    "SHORT_ENTRY_WINDOW_PERIODS": "Short Entry Window Periods",
    "WINDOW_OFFSET_MULTIPLIER": "Window Offset Multiplier",
    "USE_WINDOW_TIME_OFFSET": "Use Window Time Offset",
    "WINDOW_PRICE_OFFSET_MULTIPLIER": "Window Price Offset",
    # Time Range Filter
    "USE_TIME_RANGE_FILTER": "Use Time Range Filter",
    "ENTRY_START_HOUR": "Entry Start Hour (UTC)",
    "ENTRY_START_MINUTE": "Entry Start Minute",
    "ENTRY_END_HOUR": "Entry End Hour (UTC)",
    "ENTRY_END_MINUTE": "Entry End Minute",
    # Trading Direction
    "ENABLE_LONG_TRADES": "Enable Long Trades",
    "ENABLE_SHORT_TRADES": "Enable Short Trades",
    # Position Sizing
    "enable_risk_sizing": "Enable Risk Sizing",
    "risk_percent": "Risk Percentage per Trade",
}

# The original lookup is a substring test, so "NAME =" also matches inside a
# longer name. The lookahead keeps that behaviour while scanning each line once.
_NAME = re.compile(r"(?=(" + "|".join(sorted(CONFIG_PARAMS, key=len, reverse=True)) + r") ?=)")


def parse_strategy_config(file_path, symbol):
    """Read the settings of one strategy file without executing it.

    Every setting is stored as text, under both its original name and its GUI
    label. Returns ``{"error": ...}`` if the file does not exist.
    """
    path = Path(file_path)
    if not path.exists():
        return {"error": f"Strategy file not found: {path}"}
    try:
        content = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        content = path.read_text(encoding="latin-1")

    values = {}
    for line in content.split("\n"):
        if "=" not in line or line.lstrip().startswith("#"):
            continue
        for match in _NAME.finditer(line):
            values.setdefault(match.group(1), _clean_value(line))

    config = {}
    for param, label in CONFIG_PARAMS.items():
        if param in values:
            config[label] = config[param] = values[param]
    config["_symbol"] = symbol
    config["_raw_content"] = content[:1000]
    return config


def _clean_value(line):
    """Return the text after the first ``=``, without comment, comma or quotes."""
    value = line.split("=")[1].split("#")[0].split(",")[0].strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
        value = value[1:-1]
    return value


def missing_critical_params(config):
    """List required settings that are absent. Short settings count only if shorts are on."""
    required = list(CRITICAL_PARAMS_CORE)
    if to_bool(config.get("ENABLE_SHORT_TRADES", "False")):
        required += CRITICAL_PARAMS_SHORT
    return [param for param in required if config.get(param) is None]


class ConfigMixin:
    """Load and validate per-symbol strategy settings."""

    def load_strategy_configurations(self):
        """Load strategy configuration parameters"""

        for symbol in SYMBOLS:
            try:
                # Get symbol precision from MT5
                digits = 5  # Default
                if mt5:
                    symbol_info = mt5.symbol_info(symbol)  # type: ignore
                    if symbol_info:
                        digits = symbol_info.digits

                # Initialize strategy state - matching original strategy state machine
                self.strategy_states[symbol] = {
                    "entry_state": "SCANNING",  # SCANNING, ARMED_LONG, ARMED_SHORT, WINDOW_OPEN
                    "phase": "NORMAL",  # For display compatibility
                    "armed_direction": None,
                    "pullback_candle_count": 0,
                    "signal_trigger_candle": None,  # Store trigger candle data
                    "last_pullback_candle_high": None,
                    "last_pullback_candle_low": None,
                    "window_active": False,
                    "window_bar_start": None,
                    "window_expiry_bar": None,
                    "window_top_limit": None,
                    "window_bottom_limit": None,
                    "current_bar": 0,
                    "last_update": datetime.now(),
                    "indicators": {},
                    "crossover_data": {},
                    "digits": digits,  # MT5 symbol precision for display formatting
                }

                # Load configuration from strategy file (supports bundled EXE)
                strategy_rel_path = f"strategies/sunrise_ogle_{symbol.lower()}.py"
                strategy_file = resource_path(strategy_rel_path)

                config = parse_strategy_config(strategy_file, symbol)

                # Check for load error first
                if "error" in config:
                    self.terminal_log(f"[X] {symbol}: {config['error']}", "ERROR", critical=True)
                    self.strategy_configs[symbol] = config
                    continue

                # CRITICAL: Validate all required parameters are loaded
                is_valid, missing_params = self.validate_critical_params(symbol, config)

                if not is_valid:
                    # CRITICAL ERROR - Missing required parameters
                    self.terminal_log("", "ERROR")  # Empty line for visibility
                    self.terminal_log(f"[X] CRITICAL: {symbol} missing required parameters!", "ERROR", critical=True)
                    self.terminal_log(f"   Missing: {missing_params}", "ERROR", critical=True)
                    self.terminal_log(f"   Trading DISABLED for {symbol} until config is fixed", "ERROR", critical=True)
                    self.terminal_log(
                        f"   Will retry loading every {CONFIG_RETRY_INTERVAL // 60} minutes", "WARNING", critical=True
                    )
                    self.terminal_log("", "ERROR")  # Empty line for visibility
                    # Store config anyway but mark as invalid
                    config["_config_valid"] = False
                    config["_missing_params"] = missing_params
                    self.strategy_configs[symbol] = config
                else:
                    # All critical params present
                    config["_config_valid"] = True
                    self.strategy_configs[symbol] = config

                    # Debug log for pullback configuration
                    pullback_max = config.get("LONG_PULLBACK_MAX_CANDLES", "N/A")
                    window_periods = config.get("LONG_ENTRY_WINDOW_PERIODS", "N/A")
                    use_time_offset = config.get("USE_WINDOW_TIME_OFFSET", "N/A")

                    self.terminal_log(
                        f"[OK] {symbol}: Configuration VALID | Pullback: {pullback_max} candles, Window: {window_periods} bars, TimeOffset: {use_time_offset}",
                        "SUCCESS",
                    )

            except Exception as e:
                self.terminal_log(f"[X] {symbol}: Config load error - {str(e)}", "ERROR")
                self.strategy_configs[symbol] = {"error": str(e)}

        # Update symbol selector
        self.symbol_combo["values"] = SYMBOLS
        self.symbol_combo.set(SYMBOLS[0])
        self.on_symbol_config_select(None)

    def validate_critical_params(self, symbol, config):
        """Check required settings and record any problem in ``config_errors``.

        Returns:
            tuple: (is_valid, missing_params)
        """
        missing = missing_critical_params(config)
        if missing:
            self.config_errors[symbol] = {
                "missing_params": missing,
                "last_retry": datetime.now(),
                "error_logged": False,
            }
        else:
            self.config_errors.pop(symbol, None)
        return not missing, missing

    def check_config_retry_needed(self, symbol):
        """Check if a config retry is needed for a symbol with errors

        Returns:
            bool: True if retry should be attempted
        """
        if symbol not in self.config_errors:
            return False

        error_info = self.config_errors[symbol]
        time_since_retry = (datetime.now() - error_info["last_retry"]).total_seconds()

        return time_since_retry >= CONFIG_RETRY_INTERVAL

    def retry_load_config(self, symbol):
        """Retry loading configuration for a symbol with errors"""
        self.terminal_log(f" {symbol}: Retrying configuration load...", "WARNING", critical=True)

        try:
            strategy_rel_path = f"strategies/sunrise_ogle_{symbol.lower()}.py"
            strategy_file = resource_path(strategy_rel_path)

            config = parse_strategy_config(strategy_file, symbol)

            # Validate critical params
            is_valid, missing_params = self.validate_critical_params(symbol, config)

            if is_valid:
                # Success! Update config and clear error state
                self.strategy_configs[symbol] = config
                self.terminal_log(f"[OK] {symbol}: Configuration RECOVERED - Trading ENABLED", "SUCCESS", critical=True)
                return True
            else:
                # Still missing params
                self.config_errors[symbol]["last_retry"] = datetime.now()
                self.terminal_log(f"[X] {symbol}: Still missing parameters: {missing_params}", "ERROR", critical=True)
                self.terminal_log(
                    f" {symbol}: Next retry in {CONFIG_RETRY_INTERVAL // 60} minutes", "WARNING", critical=True
                )
                return False

        except Exception as e:
            self.config_errors[symbol]["last_retry"] = datetime.now()
            self.terminal_log(f"[X] {symbol}: Config retry FAILED - {str(e)}", "ERROR", critical=True)
            return False

    def load_utc_offset_from_config(self):
        """Load UTC offset from config file"""
        try:
            # Supports bundled EXE config paths
            config_file = resource_path(os.path.join("config", "broker_timezone.json"))

            if os.path.exists(config_file):
                with open(config_file) as f:
                    config_data = json.load(f)
                    offset = config_data.get("utc_offset", 1)
                    return offset
        except Exception as e:
            self.logger.warning(f"Could not load UTC offset from config: {e}")

        return 1  # Default: UTC+1

    def on_utc_offset_change(self, event=None):
        """Handle UTC offset change from dropdown"""
        offset_str = self.utc_offset_var.get()
        if offset_str == "UTC+1":
            self.broker_utc_offset = 1
        elif offset_str == "UTC+2":
            self.broker_utc_offset = 2
        elif offset_str == "UTC+3":
            self.broker_utc_offset = 3
        else:
            self.broker_utc_offset = 1  # Default

        # Save to config file (CWD for user-writable access)
        try:
            config_dir = os.path.join(os.getcwd(), "config")
            os.makedirs(config_dir, exist_ok=True)
            config_file = os.path.join(config_dir, "broker_timezone.json")

            config_data = {
                "utc_offset": self.broker_utc_offset,
                "description": "Broker timezone offset from UTC. Set to 1 for UTC+1 (winter), 2 for UTC+2 (summer)",
                "last_updated": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            }

            with open(config_file, "w") as f:
                json.dump(config_data, f, indent=4)

            self.terminal_log(f" Broker UTC Offset changed to: {offset_str}", "INFO", critical=True)
            self.terminal_log("   -> Saved to config/broker_timezone.json", "INFO", critical=True)
            self.terminal_log(
                "   -> Time filter will convert broker time to UTC before checking", "INFO", critical=True
            )
            self.terminal_log(
                "   -> Affects: EURUSD, AUDUSD, XAGUSD, USDCHF (assets with time filter enabled)", "INFO", critical=True
            )
        except Exception as e:
            self.terminal_log(f"[X] Failed to save UTC offset: {str(e)}", "ERROR", critical=True)
