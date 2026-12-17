# MT5 Live Trading Bot

![Version](https://img.shields.io/badge/version-1.3.0-blue)
![Python](https://img.shields.io/badge/python-3.9%2B-blue)
![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)
![License](https://img.shields.io/badge/license-MIT-green)

An automated trading bot for MetaTrader 5 (MT5), with a desktop window for monitoring it. It trades 8 forex and metal symbols on 5-minute charts using a trend, pullback and breakout strategy. Every order has a stop loss and a take profit.

![Monitor window with a GBPUSD chart and the state of each symbol](docs/images/monitor.png)

> [!WARNING]
> **Demo accounts only by default.** Clicking **Start Monitoring** turns on automatic orders. A safety lock blocks them unless MT5 is logged in to a demo account. Read [Safety](#safety) before changing it.

## Contents

- [Features](#features)
- [Getting started](#getting-started)
- [How it works](#how-it-works)
- [Safety](#safety)
- [Configuration](#configuration)
- [Known limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [Development](#development)
- [Support](#support)
- [Credits](#credits)
- [License and disclaimer](#license-and-disclaimer)

## Features

- **Automated entries and exits** on 8 symbols, with separate settings for each
- **Demo-only lock**, checked at startup and before every order
- **Risk-based position sizing** with a fixed limit per trade
- **Live window** with charts, indicators, strategy states and a log
- **Recovery** after short restarts and lost MT5 connections

## Getting started

### Requirements

- Windows
- Python 3.9 or newer
- [Git](https://git-scm.com/downloads/win), or download the project as a ZIP from GitHub
- MetaTrader 5, logged in to a **demo** account with algorithmic trading allowed

### Installation

Run these commands in PowerShell:

```powershell
git clone https://github.com/soladdev/mt5-trading-bot.git
cd mt5-trading-bot
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
venv\Scripts\python tools\check_setup.py
```

`setup.ps1` installs the dependencies in a virtual environment. `check_setup.py` checks your setup, including whether the account is a demo.

### First run

```powershell
venv\Scripts\python main.py
```

1. Set **Broker UTC Offset** to match your broker's server time, and update it when the clocks change for summer or winter. If it is wrong, trading hours will be too.
2. Check that every symbol shows a valid configuration.
3. Click **Start Monitoring**.

To run the bot without Python, build an `.exe` with the [deployment guide](docs/guides/DEPLOYMENT_GUIDE.md).

## How it works

Each symbol moves through four states:

```
SCANNING --> ARMED --> WINDOW_OPEN --> IN_TRADE
```

| State | What the bot waits for |
|---|---|
| Scanning | A close above a moving average that passes the symbol's filters |
| Armed | A pullback of 2 red candles in a row (3 for gold) |
| Window open | A breakout above the pullback, within 1 to 7 candles |
| In trade | The stop loss or take profit to be hit |

A setup is cancelled if the price turns against it. The bot only buys, and holds at most one position per symbol.

### Symbols

| Symbol | Share of balance | Stop loss | Take profit | Entry hours (UTC) |
|---|---|---|---|---|
| EURUSD | 12% | 1.5 x ATR | 10 x ATR | 21:00-03:00 |
| GBPUSD | 12% | 3.5 x ATR | 6.5 x ATR | Any |
| XAUUSD (gold) | 15% | 4.5 x ATR | 6.5 x ATR | Any |
| AUDUSD | 10% | 4.4 x ATR | 6.8 x ATR | 23:00-16:00 |
| XAGUSD (silver) | 12% | 4.5 x ATR | 6.5 x ATR | 00:00-15:00 |
| USDCHF | 15% | 2.5 x ATR | 10 x ATR | 07:00-13:00 |
| EURJPY | 12% | 3.0 x ATR | 6.5 x ATR | Any |
| USDJPY | 12% | 3.5 x ATR | 6.5 x ATR | Any |

ATR (average true range) is the average size of recent candles.

### Risk per trade

Each trade risks 1% of its symbol's share of the balance. With $50,000, a EURUSD trade risks 1% of $6,000, or **$60**. If all 8 symbols are in a trade at once, the total planned risk is 1% of the balance.

## Safety

- **Demo lock:** the bot trades only if MT5 reports a demo account. Setting `DEMO_ONLY = False` in `src/mt5_bot/settings.py` lets it trade with **real money**.
- **Risk limit:** sizes are rounded down to stay within the limit. If the broker's smallest size would risk too much, the trade is skipped, so small accounts will miss many trades.
- **Price gaps:** a sudden jump past the stop loss can lose more than planned.
- **Test scripts:** files named `tools/place_*` send orders. They also require a demo account.

## Configuration

| To change | Edit |
|---|---|
| Symbols, risk, balance shares, demo lock | `src/mt5_bot/settings.py` |
| Broker time zone | **Broker UTC Offset** in the window |
| Strategy values | `strategies/`, after reading the [strategy files policy](docs/strategy/STRATEGY_FILES_POLICY.md) |

While running, the bot creates `logs/`, `config/broker_timezone.json` and `mt5_strategy_state.json` in the folder it was started from.

## Known limitations

- **EURJPY differs from its backtest.** The backtest has a filter that the bot does not apply, so the bot takes trades the backtest would reject.
- **Exit prices differ slightly from the backtests.** The bot measures them from the closing price, the backtests from the candle's high and low.
- **Symbol names must match exactly.** Brokers that use names such as `EURUSD.a` are not supported.

Details are in [Architecture](docs/ARCHITECTURE.md#known-issues).

## Troubleshooting

| Problem | Solution |
|---|---|
| Cannot connect | Open MT5 and log in, then click **Connect** |
| Monitoring does not start | Log in to a demo account in MT5 |
| No signals | Check that the market is open, then look for rejected filters in the **Terminal Output** tab. Signals on the first candle after starting are ignored. |
| "Trade SKIPPED" in the log | The account is too small for that trade. Use a larger demo balance. |
| Trading paused for a symbol | A setting is missing from its file in `strategies/` |

## Development

| Path | Contents |
|---|---|
| `main.py` | Starts the bot |
| `src/mt5_bot/` | Bot code: `strategy/`, `trading/` and `gui/` |
| `strategies/` | Settings and backtest for each symbol |
| `tests/` | Automated tests, which never connect to a broker |
| `tools/` | Setup checks and test orders |
| `scripts/` | Setup, `.exe` build and auto-start |
| `docs/` | Documentation |
| `legacy/` | Old code the bot does not use |

Install the development tools, then run the tests and style check:

```powershell
venv\Scripts\python -m pip install -r requirements-dev.txt
venv\Scripts\python -m pytest
venv\Scripts\python -m ruff check .
```

Read [Contributing](CONTRIBUTING.md) before opening a pull request, and [Architecture](docs/ARCHITECTURE.md) to find your way around the code. The [documentation index](docs/README.md) lists everything else.

## Support

Report bugs and suggest features in [GitHub Issues](https://github.com/soladdev/mt5-trading-bot/issues). Include the steps to reproduce the problem and the relevant log lines, and remove your account number first.

## Credits

Maintained by [soladdev](https://github.com/soladdev). Originally created by [Iván Lahuerta](https://github.com/ilahuerta-IA).

## License and disclaimer

Released under the [MIT License](LICENSE).

This software is for education and is not financial advice. Trading carries a high risk of loss, and past results do not predict future ones. You are responsible for your own trades.
