"""Settings must load correctly: a wrong value here means a wrong trade."""

import pytest
from conftest import PROJECT_ROOT

from mt5_bot.settings import ASSET_ALLOCATIONS, SYMBOLS
from mt5_bot.strategy.config import missing_critical_params, parse_strategy_config
from mt5_bot.strategy.values import to_bool, to_float, to_int


def load(symbol):
    return parse_strategy_config(PROJECT_ROOT / f"strategies/sunrise_ogle_{symbol.lower()}.py", symbol)


@pytest.mark.parametrize("symbol", SYMBOLS)
def test_every_symbol_has_complete_long_only_settings(symbol):
    config = load(symbol)
    assert missing_critical_params(config) == []
    assert to_bool(config["ENABLE_LONG_TRADES"])
    assert not to_bool(config.get("ENABLE_SHORT_TRADES", "False"))


@pytest.mark.parametrize(
    ("symbol", "pullback", "window", "stop", "target"),
    [
        ("EURUSD", 2, 1, 1.5, 10.0),
        ("GBPUSD", 2, 1, 3.5, 6.5),
        ("XAUUSD", 3, 1, 4.5, 6.5),
        ("AUDUSD", 2, 1, 4.4, 6.8),
        ("XAGUSD", 2, 3, 4.5, 6.5),
        ("USDCHF", 2, 2, 2.5, 10.0),
        ("EURJPY", 2, 3, 3.0, 6.5),
        ("USDJPY", 2, 7, 3.5, 6.5),
    ],
)
def test_key_values_match_the_strategy_files(symbol, pullback, window, stop, target):
    config = load(symbol)
    assert to_int(config["LONG_PULLBACK_MAX_CANDLES"]) == pullback
    assert to_int(config["LONG_ENTRY_WINDOW_PERIODS"]) == window
    assert to_float(config["long_atr_sl_multiplier"]) == stop
    assert to_float(config["long_atr_tp_multiplier"]) == target


def test_allocations_cover_every_symbol_and_total_100_percent():
    assert set(ASSET_ALLOCATIONS) == set(SYMBOLS)
    assert sum(ASSET_ALLOCATIONS.values()) == pytest.approx(1.0)


def test_parser_ignores_comments_and_uses_the_first_match(tmp_path):
    path = tmp_path / "strategy.py"
    path.write_text("# atr_length = 99\natr_length = 10  # note\nparams = dict(\n    atr_length=20,\n)\n")
    assert parse_strategy_config(path, "TEST")["atr_length"] == "10"


def test_missing_file_and_missing_settings_are_reported(tmp_path):
    assert "error" in parse_strategy_config(tmp_path / "nope.py", "TEST")
    assert "long_atr_sl_multiplier" in missing_critical_params({})


def test_short_settings_are_required_only_when_shorts_are_enabled():
    assert "short_atr_sl_multiplier" not in missing_critical_params({})
    assert "short_atr_sl_multiplier" in missing_critical_params({"ENABLE_SHORT_TRADES": "True"})
