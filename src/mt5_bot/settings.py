"""Bot-wide constants: allocation, risk, timing and limits."""

# ==========
# RAY DALIO ALL-WEATHER PORTFOLIO ALLOCATION SYSTEM
# ==========
# 8-asset portfolio based on economic scenario hedging (v1.2.0):
# - Inflation hedge: XAUUSD (gold), XAGUSD (silver)
# - Deflation hedge: USDCHF (safe haven)
# - Balanced forex: GBPUSD, EURUSD
# - Commodity currency: AUDUSD
# - JPY exposure: EURJPY, USDJPY (carry trade + BOJ sensitivity)
#
# Position sizing formula: Risk = DEFAULT_RISK_PERCENT x allocated_capital
# Example with $50,000 balance and 1% risk per allocation:
#   XAUUSD: $50,000 x 15% = $7,500 -> $75.00 risk per trade
#   USDCHF: $50,000 x 15% = $7,500 -> $75.00 risk per trade
#   GBPUSD: $50,000 x 12% = $6,000 -> $60.00 risk per trade
#   EURUSD: $50,000 x 12% = $6,000 -> $60.00 risk per trade
#   XAGUSD: $50,000 x 12% = $6,000 -> $60.00 risk per trade
#   EURJPY: $50,000 x 12% = $6,000 -> $60.00 risk per trade
#   USDJPY: $50,000 x 12% = $6,000 -> $60.00 risk per trade
#   AUDUSD: $50,000 x 10% = $5,000 -> $50.00 risk per trade
# Total: 100% allocation across 8 assets
# ==========

# ==========
# SAFETY LOCK
# ==========
# True: the bot refuses to trade unless MetaTrader 5 is logged in to a demo account.
# Setting this to False lets the bot trade with REAL MONEY.
DEMO_ONLY = True

# Every symbol here needs a strategies/sunrise_ogle_<symbol>.py file
SYMBOLS = ["EURUSD", "GBPUSD", "XAUUSD", "AUDUSD", "XAGUSD", "USDCHF", "EURJPY", "USDJPY"]

ASSET_ALLOCATIONS = {
    "USDCHF": 0.15,  # 15% - Deflation hedge (safe haven currency)
    "XAUUSD": 0.15,  # 15% - Inflation hedge (gold standard)
    "GBPUSD": 0.12,  # 12% - Standard forex exposure
    "EURUSD": 0.12,  # 12% - Standard forex exposure
    "XAGUSD": 0.12,  # 12% - Commodity/industrial metal
    "AUDUSD": 0.10,  # 10% - Commodity currency
    "EURJPY": 0.12,  # 12% - JPY cross (Asian session + carry)
    "USDJPY": 0.12,  # 12% - JPY core pair (BOJ policy sensitivity)
}

# Default risk percentage per trade (% of allocated capital, not total portfolio)
DEFAULT_RISK_PERCENT = 0.01  # 1% of allocated capital (configurable)

# Share of the balance used for a symbol missing from ASSET_ALLOCATIONS
DEFAULT_ALLOCATION = 0.16

# ==========
# CRITICAL PARAMETERS - NO DEFAULTS ALLOWED
# ==========
# These parameters MUST be loaded from strategy files. If any are missing,
# trading is DISABLED for that symbol until config is successfully loaded.
# The bot will retry loading every 5 minutes.
# ==========

# Core critical params (always required)
CRITICAL_PARAMS_CORE = [
    # Window System (MOST CRITICAL - behavior changes completely)
    "USE_WINDOW_TIME_OFFSET",
    "WINDOW_OFFSET_MULTIPLIER",
    "WINDOW_PRICE_OFFSET_MULTIPLIER",
    # Pullback System - LONG (always required)
    "LONG_PULLBACK_MAX_CANDLES",
    "LONG_ENTRY_WINDOW_PERIODS",
    # Risk Management - LONG
    "long_atr_sl_multiplier",
    "long_atr_tp_multiplier",
    # Trading Direction
    "ENABLE_LONG_TRADES",
]

# Additional params required only if SHORT trades are enabled
CRITICAL_PARAMS_SHORT = [
    "SHORT_PULLBACK_MAX_CANDLES",
    "SHORT_ENTRY_WINDOW_PERIODS",
    "short_atr_sl_multiplier",
    "short_atr_tp_multiplier",
]

# Config retry interval in seconds
CONFIG_RETRY_INTERVAL = 300  # 5 minutes

# ==========
# STATE PERSISTENCE CONFIGURATION
# ==========
STATE_MAX_AGE_MINUTES = 30  # Auto-expire saved state older than this
STATE_FILE_NAME = "mt5_strategy_state.json"  # State file name

# Valid entry states for validation
VALID_ENTRY_STATES = ["SCANNING", "ARMED_LONG", "ARMED_SHORT", "WINDOW_OPEN"]

# ==========
# RECONNECTION CONFIGURATION
# ==========
MAX_RECONNECT_ATTEMPTS = 3  # Max consecutive reconnect attempts before giving up
RECONNECT_BACKOFF_SECONDS = 2  # Initial backoff between retries (doubles each attempt)

# ==========
# DATA FETCHING CONFIGURATION
# ==========
MIN_BARS_REQUIRED = 100  # Minimum bars needed for indicator calculation (Filter EMA period)
BARS_TO_FETCH = 151  # Bars to fetch from MT5 (1.5x Filter EMA + 1 forming candle)
CHART_DISPLAY_BARS = 100  # Bars to display in chart view

# ==========
# TIMING CONFIGURATION
# ==========
CANDLE_CHECK_SLEEP_SECONDS = 5  # Sleep between candle checks in monitor loop
GUI_UPDATE_INTERVAL_MS = 1000  # GUI refresh interval in milliseconds
HOURLY_SUMMARY_MINUTES = 60  # Minutes between hourly summary logs
