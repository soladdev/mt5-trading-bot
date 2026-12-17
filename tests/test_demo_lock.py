"""The safety lock: no orders unless MetaTrader 5 is on a demo account."""

from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest

from mt5_bot.settings import DEMO_ONLY
from mt5_bot.trading import connection
from mt5_bot.trading.connection import account_may_trade
from mt5_bot.trading.monitor import MonitorMixin

NOT_DEMO = [1, 2, None]  # contest, real, unknown


def send(bot):
    bot.state["indicators"] = {"atr": 0.0010}
    return bot.execute_trade("GBPUSD", "LONG", 1.3000, bot.strategy_configs["GBPUSD"])


def test_lock_is_on_by_default():
    assert DEMO_ONLY is True


def test_demo_account_can_trade(make_bot, mt5):
    assert send(make_bot())
    assert len(mt5.orders) == 1


@pytest.mark.parametrize("trade_mode", NOT_DEMO)
def test_order_is_blocked_on_any_other_account(make_bot, mt5, trade_mode):
    mt5.trade_mode = trade_mode
    bot = make_bot()
    assert not send(bot)
    assert mt5.orders == []
    assert any("not a demo account" in message for message in bot.messages)


def test_switching_to_a_real_account_while_running_blocks_orders(make_bot, mt5):
    bot = make_bot()
    assert send(bot)
    mt5.positions.clear()
    mt5.trade_mode = mt5.ACCOUNT_TRADE_MODE_REAL
    assert not send(bot)
    assert len(mt5.orders) == 1


def test_missing_account_is_blocked():
    assert not account_may_trade(None)


def test_lock_can_be_turned_off_on_purpose(monkeypatch):
    monkeypatch.setattr(connection, "DEMO_ONLY", False)
    assert account_may_trade(SimpleNamespace(trade_mode=2))


@pytest.mark.parametrize("trade_mode", NOT_DEMO)
def test_monitoring_does_not_start(mt5, trade_mode):
    mt5.trade_mode = trade_mode
    bot = MagicMock(mt5_connected=True, monitoring_active=False)
    MonitorMixin.start_monitoring(bot)
    assert bot.monitoring_active is False
    bot.load_strategy_state.assert_not_called()
