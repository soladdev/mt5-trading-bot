"""Position sizing decides how much money each trade can lose."""

import pytest
from conftest import make_symbol_info

from mt5_bot.trading.sizing import calculate_position_size


def test_size_loses_the_risk_amount_at_the_stop():
    # $60 risk over 20 pips (200 points) at $1 per point per lot
    size = calculate_position_size(60, 0.0020, make_symbol_info())
    assert size.lots == pytest.approx(0.30)
    assert size.lots * size.stop_points * size.value_per_point == pytest.approx(60)


def test_size_is_rounded_to_the_broker_step():
    size = calculate_position_size(12, 0.0019, make_symbol_info())
    assert size.raw_lots == pytest.approx(0.0632, abs=1e-4)
    assert size.lots == pytest.approx(0.06)


def test_minimum_size_can_risk_more_than_planned():
    """Documents current behaviour: small accounts are not protected."""
    size = calculate_position_size(0.60, 0.0019, make_symbol_info())
    assert size.lots == 0.01
    assert size.lots * size.stop_points * size.value_per_point == pytest.approx(1.90)


def test_size_never_exceeds_the_broker_maximum():
    assert calculate_position_size(1e9, 0.0020, make_symbol_info()).lots == 100.0


def test_tick_size_larger_than_point_is_converted():
    info = make_symbol_info(trade_tick_size=0.00005, trade_tick_value=5.0)
    assert calculate_position_size(60, 0.0020, info).value_per_point == pytest.approx(1.0)


def test_unusable_broker_figures_return_none():
    assert calculate_position_size(60, 0.0020, make_symbol_info(trade_tick_value=0.0)) is None
    assert calculate_position_size(60, 0.0, make_symbol_info()) is None
