"""Order placement."""

from mt5_bot.dependencies import mt5, pd
from mt5_bot.settings import ASSET_ALLOCATIONS, DEFAULT_ALLOCATION, DEFAULT_RISK_PERCENT
from mt5_bot.strategy.values import to_float
from mt5_bot.trading.connection import account_may_trade
from mt5_bot.trading.sizing import calculate_position_size

ORDER_MAGIC_NUMBER = 234000  # marks this bot's orders in MetaTrader 5
MAX_SLIPPAGE_POINTS = 20

# Bit flags in symbol_info.filling_mode
FILLING_FOK = 1
FILLING_IOC = 2
FILLING_RETURN = 4


class ExecutionMixin:
    """Sizes and sends orders to MetaTrader 5."""

    def _execute_entry(self, symbol, direction, df, current_dt, config):
        """Enter at once, for symbols whose pullback step is disabled.

        Returns True if the order was filled.
        """
        if len(df) < 1:
            self.terminal_log(f"[X] {symbol}: Cannot execute entry - no price data", "ERROR", critical=True)
            return False
        if not self._is_in_trading_time_range(current_dt, config):
            self.terminal_log(f"[T] {symbol}: Entry rejected - outside trading hours", "WARNING", critical=True)
            return False

        state = self.strategy_states[symbol]
        price = float(df["close"].iloc[-1])
        self.terminal_log(
            f" {symbol}: Executing STANDARD {direction} entry at {price:.{state.get('digits', 5)}f}",
            "INFO",
            critical=True,
        )
        if not self.execute_trade(symbol, direction, price, config):
            self.terminal_log(f"[X] {symbol}: STANDARD {direction} trade execution FAILED", "ERROR", critical=True)
            return False
        state["entry_state"] = "IN_TRADE"
        state["phase"] = "TRADE_ACTIVE"
        self._log_lines("SUCCESS", f"[OK] {symbol}: STANDARD {direction} trade executed successfully!")
        self._log_lines("INFO", f" {symbol}: State locked - No new signals until position closes")
        return True

    def execute_trade(self, symbol, direction, price, config):
        """Size and send a market order with a stop loss and take profit.

        Args:
            symbol: Trading symbol, e.g. 'XAUUSD'
            direction: 'LONG' or 'SHORT'
            price: Entry price, also the base for both exit prices
            config: Parsed strategy config

        Returns True if the order was filled.
        """
        if not mt5 or not self.mt5_connected:
            self.terminal_log(f"[X] {symbol}: Cannot execute trade - MT5 not connected", "ERROR", critical=True)
            return False
        try:
            symbol_info = self._tradable_symbol_info(symbol)
            if symbol_info is None:
                return False
            account_info = mt5.account_info()
            if account_info is None:
                self.terminal_log(f"[X] {symbol}: Failed to get account info", "ERROR", critical=True)
                return False
            if self._has_open_position(symbol):
                return False

            allocation = ASSET_ALLOCATIONS.get(symbol, DEFAULT_ALLOCATION)
            risk_amount = account_info.balance * allocation * DEFAULT_RISK_PERCENT
            self._log_allocation(symbol, account_info.balance, allocation, risk_amount)

            atr = self._current_atr(symbol)
            if atr is None:
                return False
            side = "long" if direction == "LONG" else "short"
            sl_multiplier = to_float(config.get(f"{side}_atr_sl_multiplier", "4.5"))
            tp_multiplier = to_float(config.get(f"{side}_atr_tp_multiplier", "6.5"))
            stop_distance = atr * sl_multiplier

            size = calculate_position_size(risk_amount, stop_distance, symbol_info)
            if size is None:
                self.terminal_log(
                    f"[X] {symbol}: Cannot size the trade - check the broker's tick size and tick value",
                    "ERROR",
                    critical=True,
                )
                return False
            if size.lots == 0:
                smallest_risk = symbol_info.volume_min * size.stop_points * size.value_per_point
                self._log_lines(
                    "WARNING",
                    f"[X] {symbol}: Trade SKIPPED - account too small for this trade",
                    f"   The broker's smallest size ({symbol_info.volume_min} lots) would risk "
                    f"${smallest_risk:.2f}, but the limit is ${risk_amount:.2f}",
                )
                return False
            self._log_position_size(symbol, symbol_info, size, risk_amount, stop_distance, sl_multiplier)

            sign = 1 if direction == "LONG" else -1
            sl_price = round(price - sign * stop_distance, symbol_info.digits)
            tp_price = round(price + sign * (atr * tp_multiplier), symbol_info.digits)
            request = {
                "action": mt5.TRADE_ACTION_DEAL,
                "symbol": symbol,
                "volume": size.lots,
                "type": mt5.ORDER_TYPE_BUY if direction == "LONG" else mt5.ORDER_TYPE_SELL,
                "price": price,
                "sl": sl_price,
                "tp": tp_price,
                "deviation": MAX_SLIPPAGE_POINTS,
                "magic": ORDER_MAGIC_NUMBER,
                "comment": f"Sunrise_{direction}",
                "type_time": mt5.ORDER_TIME_GTC,
                "type_filling": _filling_type(symbol_info),
            }
            self._log_lines(
                "INFO",
                f" {symbol}: Preparing {direction} order",
                f"   Entry: {price} | SL: {sl_price} (dist: {stop_distance:.5f}) | TP: {tp_price}",
                f"   Volume: {size.lots} lots | Risk: ${risk_amount:.2f} ({DEFAULT_RISK_PERCENT * 100:.1f}%)",
                f"   ATR: {atr:.5f} | SL_Multi: {sl_multiplier} | TP_Multi: {tp_multiplier}",
            )
            return self._send_order(symbol, request)
        except Exception as e:
            self.terminal_log(f"[X] {symbol}: Trade execution error: {e}", "ERROR", critical=True)
            return False

    def _tradable_symbol_info(self, symbol):
        """Return the broker's symbol details, or None if it cannot be traded."""
        symbol_info = mt5.symbol_info(symbol)
        if symbol_info is None:
            self.terminal_log(f"[X] {symbol}: Symbol not found in MT5", "ERROR", critical=True)
            return None
        if not symbol_info.visible and not mt5.symbol_select(symbol, True):
            self.terminal_log(f"[X] {symbol}: Failed to select symbol", "ERROR", critical=True)
            return None
        return symbol_info

    def _has_open_position(self, symbol):
        """Return True, and log the details, if the symbol already has a position."""
        positions = mt5.positions_get(symbol=symbol)
        if not positions:
            return False
        self._log_lines(
            "WARNING",
            f" {symbol}: Position already exists - Skipping duplicate entry",
            *(f"   Existing: Ticket #{p.ticket} | {p.type} | Volume: {p.volume} lots" for p in positions),
        )
        return True

    def _current_atr(self, symbol):
        """Return the symbol's latest stored ATR, or None if it is unusable."""
        atr = self.strategy_states.get(symbol, {}).get("indicators", {}).get("atr")
        if atr is None or pd.isna(atr) or atr <= 0:
            self.terminal_log(
                f"[X] {symbol}: Invalid ATR value for stop loss calculation (ATR={atr})", "ERROR", critical=True
            )
            return None
        return atr

    def _send_order(self, symbol, request):
        """Send the order and log the broker's answer. Returns True if it was filled."""
        # Checked for every order: the account can be switched in MetaTrader 5 at any time
        if not account_may_trade(mt5.account_info()):
            self.terminal_log(f"[X] {symbol}: Order BLOCKED - not a demo account", "ERROR", critical=True)
            return False
        result = mt5.order_send(request)
        if result is None:
            self.terminal_log(f"[X] {symbol}: Order send failed - No response", "ERROR", critical=True)
            return False
        if result.retcode != mt5.TRADE_RETCODE_DONE:
            self.terminal_log(
                f"[X] {symbol}: Order failed - Code: {result.retcode}, {result.comment}", "ERROR", critical=True
            )
            return False
        self._log_lines(
            "SUCCESS",
            f"[OK] {symbol}: Order executed successfully!",
            f"   Order: #{result.order} | Deal: #{result.deal}",
            f"   Volume: {result.volume} lots @ {result.price}",
        )
        return True

    def _log_lines(self, level, *lines):
        for line in lines:
            self.terminal_log(line, level, critical=True)

    def _log_allocation(self, symbol, balance, allocation, risk_amount):
        self._log_lines(
            "INFO",
            f" {symbol}: Dalio Allocation System",
            f"   Portfolio Balance: ${balance:,.2f}",
            f"   Asset Allocation: {allocation * 100:.0f}% = ${balance * allocation:,.2f}",
            f"   Risk Per Trade: {DEFAULT_RISK_PERCENT * 100:.1f}% of allocated = ${risk_amount:.2f}",
        )

    def _log_position_size(self, symbol, info, size, risk_amount, stop_distance, sl_multiplier):
        final_risk = size.lots * size.stop_points * size.value_per_point
        self._log_lines(
            "INFO",
            f" {symbol}: POSITION SIZE",
            f"   Broker: contract {info.trade_contract_size:,.0f} | point {info.point:.5f} | "
            f"tick size {info.trade_tick_size:.5f} | tick value ${info.trade_tick_value:.5f}",
            f"   Stop: {stop_distance:.5f} ({size.stop_points:.1f} points, {sl_multiplier:.1f} x ATR)",
            f"   Size: ${risk_amount:.2f} / ({size.stop_points:.1f} points x ${size.value_per_point:.5f}) "
            f"= {size.raw_lots:.6f} lots",
            f"   Final Volume: {size.lots:.6f} lots "
            f"(min={info.volume_min}, max={info.volume_max}, step={info.volume_step})",
            f"   Risk at stop: ${final_risk:.2f} (target ${risk_amount:.2f})",
        )


def _filling_type(symbol_info):
    """Choose an order filling mode that the broker supports."""
    if symbol_info.filling_mode & FILLING_IOC:
        return mt5.ORDER_FILLING_IOC
    if symbol_info.filling_mode & FILLING_FOK:
        return mt5.ORDER_FILLING_FOK
    if symbol_info.filling_mode & FILLING_RETURN:
        return mt5.ORDER_FILLING_RETURN
    return mt5.ORDER_FILLING_FOK
