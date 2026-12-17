import pandas as pd
import pytest

from mt5_bot.strategy.indicators import EmaPeriods, average_true_range, crossed_emas, ema


def test_ema_of_period_one_is_the_price():
    prices = pd.Series([1.0, 3.0, 2.0])
    assert ema(prices, 1).tolist() == prices.tolist()


def test_ema_uses_the_standard_formula():
    # alpha = 2 / (3 + 1) = 0.5
    assert ema(pd.Series([1.0, 2.0, 4.0]), 3).tolist() == [1.0, 1.5, 2.75]


def test_atr_counts_gaps_between_candles():
    df = pd.DataFrame({"high": [10, 15], "low": [9, 14], "close": [9.5, 14.5]}, dtype=float)
    # Candle 2 spans from the previous close (9.5) to its own high (15)
    assert average_true_range(df, 1) == pytest.approx(5.5)


def test_crossovers_name_the_emas_that_were_crossed():
    periods = EmaPeriods(fast=5, medium=5, slow=10, filter=20)
    falling = [100 - i for i in range(30)]
    assert crossed_emas(pd.Series([*falling, 150.0]), periods) == (["Fast", "Medium", "Slow"], [])
    assert crossed_emas(pd.Series([-p for p in [*falling, 150.0]]), periods) == ([], ["Fast", "Medium", "Slow"])
    assert crossed_emas(pd.Series(falling, dtype=float), periods) == ([], [])
