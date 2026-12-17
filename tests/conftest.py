"""Shared fixtures. MetaTrader 5 is replaced with a fake, so no test can trade."""

import logging
import sys
import types
from pathlib import Path
from types import SimpleNamespace

import pandas as pd
import pytest

PROJECT_ROOT = Path(__file__).resolve().parents[1]


class FakeMT5(types.ModuleType):
    """The parts of the MetaTrader5 module that the bot uses."""

    TIMEFRAME_M5 = 5
    ORDER_TYPE_BUY, ORDER_TYPE_SELL = 0, 1
    ORDER_FILLING_FOK, ORDER_FILLING_IOC, ORDER_FILLING_RETURN = 0, 1, 2
    TRADE_ACTION_DEAL, ORDER_TIME_GTC, TRADE_RETCODE_DONE = 1, 0, 10009
    ACCOUNT_TRADE_MODE_DEMO, ACCOUNT_TRADE_MODE_CONTEST, ACCOUNT_TRADE_MODE_REAL = 0, 1, 2

    def __init__(self):
        super().__init__("MetaTrader5")
        self.reset()

    def reset(self):
        self.orders = []
        self.positions = {}
        self.balance = 10_000.0
        self.retcode = self.TRADE_RETCODE_DONE
        self.trade_mode = self.ACCOUNT_TRADE_MODE_DEMO

    def account_info(self):
        return SimpleNamespace(login=1, balance=self.balance, trade_mode=self.trade_mode)

    def symbol_info(self, symbol):
        return make_symbol_info()

    def positions_get(self, symbol):
        return self.positions.get(symbol, ())

    def order_send(self, request):
        self.orders.append(request)
        if self.retcode == self.TRADE_RETCODE_DONE:
            self.positions[request["symbol"]] = (SimpleNamespace(ticket=1, type=request["type"], volume=0.01),)
        return SimpleNamespace(
            retcode=self.retcode, comment="", order=1, deal=1, volume=request["volume"], price=request["price"]
        )


def make_symbol_info(**overrides):
    """Broker details for a standard 5-digit forex pair."""
    info = {
        "visible": True,
        "point": 0.00001,
        "digits": 5,
        "trade_contract_size": 100_000,
        "trade_tick_value": 1.0,
        "trade_tick_size": 0.00001,
        "volume_min": 0.01,
        "volume_max": 100.0,
        "volume_step": 0.01,
        "filling_mode": 3,
    }
    return SimpleNamespace(**{**info, **overrides})


# Must happen before any mt5_bot import, which is why it is not a fixture
_fake_mt5 = sys.modules["MetaTrader5"] = FakeMT5()


@pytest.fixture
def mt5():
    _fake_mt5.reset()
    return _fake_mt5


@pytest.fixture
def make_bot(mt5):
    """Build the trading logic without a window. Logged messages are in ``bot.messages``."""
    from mt5_bot.strategy.config import parse_strategy_config
    from mt5_bot.strategy.filters import FilterMixin
    from mt5_bot.strategy.signals import SignalMixin
    from mt5_bot.strategy.state_machine import StateMachineMixin
    from mt5_bot.trading.execution import ExecutionMixin

    class Bot(SignalMixin, FilterMixin, StateMachineMixin, ExecutionMixin):
        def __init__(self, symbol, config_overrides):
            config = parse_strategy_config(PROJECT_ROOT / f"strategies/sunrise_ogle_{symbol.lower()}.py", symbol)
            self.symbol = symbol
            self.strategy_configs = {symbol: {**config, **config_overrides}}
            self.strategy_states = {symbol: {"current_bar": 0, "digits": 5}}
            self._reset_entry_state(symbol)
            self.state = self.strategy_states[symbol]
            self.mt5_connected = True
            self.broker_utc_offset = 2
            self.first_candle_seen = {}
            self.logger = logging.getLogger("test")
            self.messages = []

        def terminal_log(self, message, level="NORMAL", critical=False):
            self.messages.append(message)

        def process(self, df):
            """Handle the newest candle in ``df`` the way the monitor does."""
            indicators = self.calculate_indicators(df, self.symbol)
            result = self.determine_strategy_phase(self.symbol, df, indicators)
            self.state["indicators"] = indicators
            return result

    return lambda symbol="GBPUSD", **overrides: Bot(symbol, overrides)


@pytest.fixture
def make_candles():
    """Build 5-minute candles from closing prices. Each opens at the previous close."""

    def build(closes, wick=0.0001, start="2025-03-03 12:00"):
        closes = pd.Series(closes, dtype=float)
        opens = closes.shift().fillna(closes.iloc[0])
        return pd.DataFrame(
            {
                "time": pd.date_range(start, periods=len(closes), freq="5min"),
                "open": opens,
                "high": pd.concat([opens, closes], axis=1).max(axis=1) + wick,
                "low": pd.concat([opens, closes], axis=1).min(axis=1) - wick,
                "close": closes,
            }
        )

    return build
