# Legacy code

Nothing here is used by the bot, and none of it is maintained. It is kept for reference only.

| File | What it was |
|---|---|
| `mt5_live_trading_connector.py` | First version of the bot. Its signal function is a placeholder that never trades. |
| `sunrise_signal_adapter.py` | Early signal generator. The bot loaded it but never used its signals. |
| `deep_stress_test.py`, `monitor_components_check.py` | Checks for the signal adapter. |
| `signal_detection_demo.py` | Early signal checker. Needs a credentials file the bot no longer uses. |
| `position_sizing_demo.py`, `verify_all_symbols.py` | Sizing checks with outdated allocations. Replaced by `tests/test_sizing.py`. |
