"""Position sizing. Pure functions with no bot state, so they are easy to test."""

from typing import NamedTuple, Optional


class PositionSize(NamedTuple):
    """Result of a lot-size calculation."""

    lots: float  # rounded and limited to what the broker accepts
    raw_lots: float  # exact size before rounding
    stop_points: float  # stop distance in broker points
    value_per_point: float  # account currency per point for one lot


def calculate_position_size(risk_amount, stop_distance, symbol_info) -> Optional[PositionSize]:
    """Find the trade size that loses ``risk_amount`` if the stop is hit.

    The result is limited to the broker's volume range. If the exact size is
    below the minimum, the minimum is used, so the real risk can then be higher
    than ``risk_amount``.

    Returns None when the broker's figures make the calculation impossible.
    """
    point = symbol_info.point
    tick_size = symbol_info.trade_tick_size
    tick_value = symbol_info.trade_tick_value

    if tick_size > 0 and point > 0:
        value_per_point = tick_value * (point / tick_size)
    else:
        value_per_point = tick_value if tick_value > 0 else 0.01

    stop_points = stop_distance / point
    if value_per_point <= 0 or stop_points <= 0:
        return None

    raw_lots = risk_amount / (stop_points * value_per_point)
    step = symbol_info.volume_step
    lots = round(raw_lots / step) * step
    lots = max(symbol_info.volume_min, min(lots, symbol_info.volume_max))
    return PositionSize(lots, raw_lots, stop_points, value_per_point)
