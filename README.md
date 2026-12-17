# MT5 Live Trading Bot

A Windows desktop bot that trades 8 markets automatically through MetaTrader 5. It watches 5-minute charts, waits for an upward move and a short pullback, and buys when price breaks out again. Every trade has a stop loss and a take profit.

![Monitor window](docs/images/monitor.png)

> **Demo accounts only.** Clicking **Start Monitoring** turns on automatic orders. The bot refuses to trade unless MetaTrader 5 is logged in to a demo account. The lock is `DEMO_ONLY` in `src/mt5_bot/settings.py`. Turning it off lets the bot trade with real money.

## Quick start

You need Windows, Python 3.9 or newer, and MetaTrader 5 logged in to a **demo** account with algorithmic trading allowed.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
venv\Scripts\python tools\check_setup.py
venv\Scripts\python main.py
```

In the window:

1. Set **Broker UTC Offset** to your broker's server time. Trading hours are wrong otherwise.
2. Check that every symbol shows a valid configuration.
3. Click **Start Monitoring**.

## How it trades

```
SCANNING --> ARMED --> WINDOW_OPEN --> IN_TRADE
```

1. **Scanning:** waits for the price to close above a moving average and pass the symbol's filters.
2. **Armed:** waits for 2 red candles in a row (3 for gold).
3. **Window open:** waits 1 to 7 candles for a breakout above the last red candle.
4. **In trade:** holds until the stop loss or take profit is hit.

The bot only buys. Each trade risks 1% of the share of the balance assigned to its symbol:

| Symbol | Share | Stop loss | Take profit | Trading hours (UTC) |
|---|---|---|---|---|
| EURUSD | 12% | 1.5 x ATR | 10 x ATR | 21:00-03:00 |
| GBPUSD | 12% | 3.5 x ATR | 6.5 x ATR | Any |
| XAUUSD (gold) | 15% | 4.5 x ATR | 6.5 x ATR | Any |
| AUDUSD | 10% | 4.4 x ATR | 6.8 x ATR | 23:00-16:00 |
| XAGUSD (silver) | 12% | 4.5 x ATR | 6.5 x ATR | 00:00-15:00 |
| USDCHF | 15% | 2.5 x ATR | 10 x ATR | 07:00-13:00 |
| EURJPY | 12% | 3.0 x ATR | 6.5 x ATR | Any |
| USDJPY | 12% | 3.5 x ATR | 6.5 x ATR | Any |

ATR is the average size of recent candles.

Sizes are rounded down, so the planned loss never exceeds the limit. If the broker's smallest size would still risk too much, the trade is skipped and the log says so. Small accounts will skip many trades. A sudden price jump can still lose more than planned.

Signals on the first candle after you click **Start Monitoring** are ignored.

## Known issues

- **EURJPY skips one of its filters.** Its backtest rejects some trades that the bot accepts. See [Architecture](docs/ARCHITECTURE.md#known-issues).
- **Stop loss and take profit are placed slightly differently from the backtest.**

## Project layout

| Path | Contents |
|---|---|
| `main.py` | Starts the bot |
| `src/mt5_bot/` | Bot code: `strategy/`, `trading/` and `gui/` |
| `strategies/` | Settings and backtest for each symbol. [Read-only](docs/strategy/STRATEGY_FILES_POLICY.md). |
| `tests/` | Automated tests. They never connect to a broker. |
| `tools/` | Manual checks. The `place_*` scripts **send real orders**. |
| `scripts/` | Setup, `.exe` build and auto-start |
| `docs/` | [Documentation](docs/README.md) |
| `legacy/` | Old code the bot does not use |

While running, the bot creates `logs/`, `config/broker_timezone.json` and `mt5_strategy_state.json` in the folder it was started from.

## Development

```powershell
venv\Scripts\python -m pip install -r requirements-dev.txt
venv\Scripts\python -m pytest
venv\Scripts\python -m ruff check .
```

See [CONTRIBUTING.md](CONTRIBUTING.md), and [the deployment guide](docs/guides/DEPLOYMENT_GUIDE.md) to build an `.exe`.

## Troubleshooting

| Problem | Try |
|---|---|
| Monitoring does not start | Log in to a demo account in MetaTrader 5 |
| "Trade SKIPPED" in the log | The account is too small for that trade. Use a larger demo balance. |
| Cannot connect | Open MetaTrader 5 and log in, then click **Connect** |
| No signals | Check that the market is open, then look for rejected filters in the **Terminal Output** tab |
| Symbol not found | Your broker may use another name, such as `EURUSD.a`. The bot needs the exact names above. |
| Trading paused for a symbol | A setting is missing from its file in `strategies/` |

## License and disclaimer

MIT, see [LICENSE](LICENSE). This software is for education. Trading carries a high risk of loss, past results do not predict future ones, and you are responsible for your own trades.
