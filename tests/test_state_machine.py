"""Walk the strategy through complete setups, one candle at a time."""

import pytest

# A flat market, a jump above the averages, then two small red candles
FLAT = [1.3000 - 0.00001 * i for i in range(120)]
SIGNAL = [*FLAT, 1.3030]
PULLBACK = [*SIGNAL, 1.3028, 1.3026]


def feed(bot, make_candles, closes, first):
    """Process every candle from index ``first``; return the state after each."""
    candles = make_candles(closes)
    return [bot.process(candles.iloc[: end + 1]) for end in range(first, len(closes))]


def test_complete_setup_places_one_order(make_bot, make_candles, mt5):
    bot = make_bot("GBPUSD")
    # GBPUSD needs a close one candle range above the last red candle
    states = feed(bot, make_candles, [*PULLBACK, 1.3040, 1.3041], 119)
    assert states == ["SCANNING", "ARMED_LONG", "ARMED_LONG", "WINDOW_OPEN", "IN_TRADE", "IN_TRADE"]

    (order,) = mt5.orders
    assert order["type"] == mt5.ORDER_TYPE_BUY
    assert order["price"] == pytest.approx(1.3040)
    assert order["sl"] < order["price"] < order["tp"]
    reward_to_risk = (order["tp"] - order["price"]) / (order["price"] - order["sl"])
    assert reward_to_risk == pytest.approx(6.5 / 3.5, rel=0.01)


def test_green_candle_during_pullback_cancels_the_setup(make_bot, make_candles, mt5):
    states = feed(make_bot(), make_candles, [*SIGNAL, 1.3028, 1.3032], 119)
    assert states == ["SCANNING", "ARMED_LONG", "ARMED_LONG", "SCANNING"]
    assert mt5.orders == []


def test_falling_back_through_the_averages_cancels_the_setup(make_bot, make_candles, mt5):
    bot = make_bot()
    assert feed(bot, make_candles, [*SIGNAL, 1.2980], 119)[-1] == "SCANNING"
    assert any("GLOBAL INVALIDATION" in message for message in bot.messages)
    assert mt5.orders == []


def test_breaking_the_lower_limit_waits_for_a_new_pullback(make_bot, make_candles, mt5):
    assert feed(make_bot(), make_candles, [*PULLBACK, 1.3015], 119)[-1] == "ARMED_LONG"
    assert mt5.orders == []


def test_window_expires_without_a_breakout(make_bot, make_candles, mt5):
    # GBPUSD's window lasts 1 candle after the one that opened it
    assert feed(make_bot(), make_candles, [*PULLBACK, 1.3026, 1.3026], 119)[-2:] == ["WINDOW_OPEN", "ARMED_LONG"]
    assert mt5.orders == []


def test_breakout_outside_trading_hours_is_skipped(make_bot, make_candles, mt5):
    bot = make_bot(
        **{"USE_TIME_RANGE_FILTER": "True", "ENTRY_START_HOUR": "1", "ENTRY_END_HOUR": "2", "ENTRY_END_MINUTE": "0"}
    )
    feed(bot, make_candles, [*PULLBACK, 1.3040], 119)
    assert mt5.orders == []


def test_existing_position_blocks_new_signals(make_bot, make_candles, mt5):
    bot = make_bot()
    feed(bot, make_candles, [*PULLBACK, 1.3040], 119)
    assert not bot.execute_trade("GBPUSD", "LONG", 1.3040, bot.strategy_configs["GBPUSD"])
    assert len(mt5.orders) == 1

    mt5.positions.clear()  # the stop or target was hit
    assert feed(bot, make_candles, [*PULLBACK, 1.3040, 1.3041], 124) == ["SCANNING"]


def test_rejected_order_returns_to_scanning(make_bot, make_candles, mt5):
    mt5.retcode = 10004
    assert feed(make_bot(), make_candles, [*PULLBACK, 1.3040], 119)[-1] == "SCANNING"


def test_missed_candles_are_all_processed(make_bot, make_candles, mt5):
    bot = make_bot()
    candles = make_candles(PULLBACK)
    bot.process(candles.iloc[:120])
    bot.process(candles.iloc[:121])
    assert bot.process(candles) == "WINDOW_OPEN"  # two candles arrive at once


@pytest.mark.parametrize(("symbol", "scale"), [("EURUSD", 1.0), ("XAUUSD", 2000.0)])
def test_atr_change_settings_do_not_block_signals(make_bot, make_candles, symbol, scale):
    """These settings once blocked every EURUSD and gold signal. The backtests ignore them."""
    bot = make_bot(symbol, LONG_ATR_MIN_THRESHOLD="0", LONG_ATR_MAX_THRESHOLD="999")
    states = feed(bot, make_candles, [price * scale for price in SIGNAL], 119)
    assert states[-1] == "ARMED_LONG"


def test_atr_outside_the_allowed_range_still_blocks_signals(make_bot, make_candles):
    bot = make_bot("EURUSD", LONG_ATR_MIN_THRESHOLD="0.5", LONG_ATR_MAX_THRESHOLD="999")
    assert feed(bot, make_candles, SIGNAL, 119)[-1] == "SCANNING"


def test_signal_on_the_first_candle_after_starting_is_ignored(make_bot, make_candles):
    assert feed(make_bot(), make_candles, SIGNAL, 120) == ["SCANNING"]


@pytest.mark.parametrize("broker_time", ["2001-01-01 00:00", "2099-01-01 00:00"])
def test_pc_clock_does_not_affect_signals(make_bot, make_candles, broker_time):
    bot = make_bot()
    candles = make_candles(SIGNAL, start=broker_time)
    assert [bot.process(candles.iloc[:end]) for end in (120, 121)] == ["SCANNING", "ARMED_LONG"]
