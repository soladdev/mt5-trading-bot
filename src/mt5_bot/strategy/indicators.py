"""Indicator maths. Pure functions with no bot state, so they are easy to test."""

from typing import NamedTuple

from mt5_bot.dependencies import np, pd
from mt5_bot.strategy.values import to_int


class EmaPeriods(NamedTuple):
    """EMA lengths for one symbol."""

    fast: int
    medium: int
    slow: int
    filter: int


def ema_periods(config) -> EmaPeriods:
    """Read the EMA lengths from a parsed strategy config."""
    return EmaPeriods(
        fast=to_int(config.get("ema_fast_length", "18")),
        medium=to_int(config.get("ema_medium_length", "18")),
        slow=to_int(config.get("ema_slow_length", "24")),
        filter=to_int(config.get("ema_filter_price_length", "100")),
    )


def ema(close, period):
    """Exponential moving average using the same formula as MetaTrader 5."""
    return close.ewm(span=period, adjust=False).mean()


def average_true_range(df, period):
    """Latest simple-average ATR, or NaN when there are not enough candles."""
    high, low = df["high"].to_numpy(), df["low"].to_numpy()
    previous_close = df["close"].shift().to_numpy()
    # fmax ignores the NaN that the first candle has for its previous close
    true_range = np.fmax(high - low, np.fmax(np.abs(high - previous_close), np.abs(low - previous_close)))
    atr = pd.Series(true_range).rolling(period).mean().iloc[-1]
    if pd.isna(atr) or atr <= 0:
        atr = true_range[-period:].mean()
    return atr


def crossed_emas(close, periods: EmaPeriods):
    """Find which EMAs the latest closing price crossed.

    The close itself is the strategy's "confirm" EMA, whose period is 1.
    Crossovers use pandas' weighted EMA (``adjust=True``), as the bot always
    has. With 150 candles it differs only marginally from :func:`ema`.

    Returns:
        tuple: names of the EMAs crossed upwards, names crossed downwards
    """
    previous_price, price = close.iloc[-2], close.iloc[-1]
    averages = {}
    up, down = [], []
    for name, period in (("Fast", periods.fast), ("Medium", periods.medium), ("Slow", periods.slow)):
        if period not in averages:
            averages[period] = close.ewm(span=period).mean().iloc[-2:].to_numpy()
        previous_average, average = averages[period]
        if price > average and previous_price <= previous_average:
            up.append(name)
        if price < average and previous_price >= previous_average:
            down.append(name)
    return up, down
