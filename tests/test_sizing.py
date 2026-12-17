"""Position sizing decides how much money each trade can lose."""

import pytest
from conftest import make_symbol_info

from mt5_bot.trading.sizing import calculate_position_size


def test_size_loses_the_risk_amount_at_the_stop():
    # $60 risk over 20 pips (200 points) at $1 per point per lot
    size = calculate_position_size(60, 0.0020, make_symbol_info())
    assert size.lots == pytest.approx(0.30)
    assert size.lots * size.stop_points * size.value_per_point == pytest.approx(60)


def test_size_is_rounded_down_so_risk_stays_within_the_limit():
    size = calculate_position_size(13, 0.0019, make_symbol_info())
    assert size.raw_lots == pytest.approx(0.0684, abs=1e-4)
    assert size.lots == 0.06


def test_exact_steps_are_not_lost_to_float_error():
    # 0.29 / 0.01 is 28.999999999999996 in floating point
    assert calculate_position_size(29, 0.0010, make_symbol_info()).lots == 0.29


def test_trade_is_skipped_when_the_minimum_size_risks_too_much():
    # The smallest trade would lose $1.90 at the stop
    assert calculate_position_size(1.89, 0.0019, make_symbol_info()).lots == 0
    assert calculate_position_size(1.90, 0.0019, make_symbol_info()).lots == 0.01


@pytest.mark.parametrize("risk", [0.5, 3.33, 17.77, 60, 123.45])
@pytest.mark.parametrize("stop", [0.0007, 0.0019, 0.0123])
def test_planned_loss_never_exceeds_the_limit(risk, stop):
    size = calculate_position_size(risk, stop, make_symbol_info())
    assert size.lots * size.stop_points * size.value_per_point <= risk + 1e-6


def test_small_account_sends_no_order(make_bot, mt5):
    mt5.balance = 100.0
    bot = make_bot()
    bot.state["indicators"] = {"atr": 0.0010}
    assert not bot.execute_trade("GBPUSD", "LONG", 1.3000, bot.strategy_configs["GBPUSD"])
    assert mt5.orders == []
    assert any("SKIPPED" in message for message in bot.messages)


def test_size_never_exceeds_the_broker_maximum():
    assert calculate_position_size(1e9, 0.0020, make_symbol_info()).lots == 100.0


def test_tick_size_larger_than_point_is_converted():
    info = make_symbol_info(trade_tick_size=0.00005, trade_tick_value=5.0)
    assert calculate_position_size(60, 0.0020, info).value_per_point == pytest.approx(1.0)


def test_unusable_broker_figures_return_none():
    assert calculate_position_size(60, 0.0020, make_symbol_info(trade_tick_value=0.0)) is None
    assert calculate_position_size(60, 0.0, make_symbol_info()) is None
