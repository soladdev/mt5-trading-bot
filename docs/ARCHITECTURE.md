# Architecture

The bot is one Python process with a Tkinter window and one background thread that does the trading.

## Modules

```
src/mt5_bot/
    settings.py           Symbols, allocation, risk and timing constants
    dependencies.py       Optional imports (MetaTrader5, pandas, matplotlib)
    paths.py              File locations for source and .exe builds
    strategy/
        config.py         Reads settings from strategies/*.py
        values.py         Converts setting text to numbers and booleans
        indicators.py     EMA, ATR and crossover maths
        signals.py        Indicators and signals for one symbol
        filters.py        Entry filters
        state_machine.py  The trading decision
    trading/
        connection.py     Connect and reconnect to MetaTrader 5
        monitor.py        Background loop
        sizing.py         Lot size
        execution.py      Sends orders
        state_store.py    Saves state between restarts
    gui/
        app.py            Main window class and main()
        layout.py         Panels and tabs
        charts.py         Candlestick chart
        displays.py       Tables and text panels
        terminal.py       Log file and on-screen log
```

`indicators.py`, `sizing.py` and `values.py` are pure functions. The other modules each define one mixin, and `TradingMonitorApp` in `gui/app.py` combines them. All shared state is created in its `__init__`.

## What happens on each candle

1. `advanced_monitoring_loop` wakes every 5 seconds and acts in the first 10 seconds after a 5-minute mark.
2. `monitor_strategy_phase` downloads 151 candles and drops the one still forming.
3. `calculate_indicators` works out the averages and ATR, and stores any crossover that passes the filters.
4. `determine_strategy_phase` advances the state machine, and may call `execute_trade`.
5. State is saved to `mt5_strategy_state.json`. It is reused after a restart if it is under 30 minutes old.

## States

| State | Leaves when |
|---|---|
| `SCANNING` | A bullish crossover passes the filters: go to `ARMED_LONG` |
| `ARMED_LONG` | Enough red candles: `WINDOW_OPEN`. A green candle, or a red one that crosses back below an average: `SCANNING` |
| `WINDOW_OPEN` | Breaks the top limit and passes the final checks: `IN_TRADE`. Breaks the bottom limit or expires: `ARMED_LONG` |
| `IN_TRADE` | The broker reports no open position: `SCANNING` |

Any open position on a symbol counts as `IN_TRADE`, including one you opened by hand.

## Changing settings

- **Risk and allocation:** `settings.py`.
- **Strategy values:** `strategies/sunrise_ogle_<symbol>.py`. The bot reads these as text and never runs them. Read the [policy](strategy/STRATEGY_FILES_POLICY.md) first.
- **Adding a symbol:** add its strategy file, then add it to `SYMBOLS` and `ASSET_ALLOCATIONS`.

## Safety rules

- **Demo lock.** With `DEMO_ONLY = True`, `start_monitoring` and `_send_order` refuse any account that MetaTrader 5 does not report as demo. `_send_order` is the only place that sends orders, and it checks every time because the account can be switched while the bot runs.
- **Risk limit.** `calculate_position_size` rounds down. It returns 0 lots, and the trade is skipped, if the broker's minimum would exceed the limit.
- **Old signals.** Crossovers on the first candle seen after Start are ignored. This uses broker time only, so the PC's clock does not matter.

## Volatility settings that are not used

The strategy files have settings for the change in ATR, such as `LONG_USE_ATR_INCREMENT_FILTER`. The bot ignores them. In the EURUSD and XAUUSD backtests, the only code that applies them is `_handle_long_pullback_entry`, which is never reached, so the backtest results do not include them either.

## Known issues

1. **EURJPY differs from its backtest.** That backtest does apply the ATR-change settings at the breakout, in `_validate_all_entry_filters`. It rejects every trade where ATR fell, because the allowed range is impossible (minimum 0, maximum -0.002), and limits how much ATR may rise. The bot has never done this, so it takes trades the backtest would reject.
2. **Exits differ from the backtest.** The bot measures them from the closing price, the backtest from the candle's low and high.
