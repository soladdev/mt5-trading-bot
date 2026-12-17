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

## Known issues

These affect trading, so they were left unchanged when the code was reorganized.

1. **EURUSD and XAUUSD never trade.** Their settings require volatility to rise by a minimum amount between the signal and the breakout. The bot checks this at the signal, when the rise is always zero, so it rejects every one. The backtest checks it at the breakout. `tests/test_state_machine.py` has an expected-failure test for this.
2. **EURJPY's volatility check is also mistimed.** It compares each signal with the previous, unrelated setup.
3. **The minimum lot size overrides the risk limit.** See `calculate_position_size`.
4. **The startup check compares two clocks.** Candles use broker time and `bot_startup_time` uses PC time. If the PC is ahead, new signals are ignored until broker time catches up.
5. **Exits differ from the backtest.** The bot measures them from the closing price, the backtest from the candle's low and high.
6. **There is no demo-account check.**
