"""Position sizing. Pure functions with no bot state, so they are easy to test."""

import math
from typing import NamedTuple, Optional

ROUNDING_TOLERANCE = 1e-9  # so that 0.3 / 0.1 counts as 3 steps, not 2.999...


class PositionSize(NamedTuple):
    """Result of a lot-size calculation."""

    lots: float  # size to trade, or 0 if the smallest allowed trade risks too much
    raw_lots: float  # exact size before rounding
    stop_points: float  # stop distance in broker points
    value_per_point: float  # account currency per point for one lot


def calculate_position_size(risk_amount, stop_distance, symbol_info) -> Optional[PositionSize]:
    """Find the trade size that loses ``risk_amount`` if the stop is hit.

    The size is rounded down to the broker's step, so the planned loss is never
    more than ``risk_amount``. If that is below the broker's minimum, ``lots`` is
    0 and the trade must be skipped.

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
    lots = round(math.floor(raw_lots / step + ROUNDING_TOLERANCE) * step, 8)
    lots = min(lots, symbol_info.volume_max)
    if lots < symbol_info.volume_min:
        lots = 0.0
    return PositionSize(lots, raw_lots, stop_points, value_per_point)
