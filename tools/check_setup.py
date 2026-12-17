"""MT5 Quick Test Script
====================
Simple script to test MetaTrader 5 installation and basic connection.
Run this first to verify your setup before starting the bot.
"""

import sys
from pathlib import Path

def test_mt5_installation():
    """Test if MT5 package is properly installed"""
    print("🔧 Testing MT5 package installation...")
    
    try:
        import MetaTrader5 as mt5
        print("✅ MetaTrader5 package found")
        
        # Get version info
        try:
            version = mt5.__version__
            print(f"📦 MT5 package version: {version}")
        except:
            print("📦 MT5 package version: Unknown")
        
        return True
    except ImportError as e:
        print(f"❌ MetaTrader5 package not found: {e}")
        print("💡 Install with: pip install MetaTrader5")
        return False

def test_mt5_terminal():
    """Test if MT5 terminal is running and accessible"""
    print("\n🔧 Testing MT5 terminal connection...")
    
    try:
        import MetaTrader5 as mt5
        
        # Try to initialize
        if not mt5.initialize():
            error = mt5.last_error()
            print(f"❌ MT5 terminal initialization failed: {error}")
            print("💡 Make sure MetaTrader 5 terminal is running")
            return False
        
        print("✅ MT5 terminal is accessible")
        
        # Get terminal info
        terminal_info = mt5.terminal_info()
        if terminal_info:
            print(f"📊 MT5 Terminal: {terminal_info.name}")
            print(f"📊 Build: {terminal_info.build}")
            print(f"📊 Path: {terminal_info.path}")
        
        # Cleanup
        mt5.shutdown()
        return True
        
    except Exception as e:
        print(f"❌ Error testing MT5 terminal: {e}")
        return False

def test_account():
    """Show which account the bot would trade on"""
    print("\n🔧 Checking the logged-in account...")
    import MetaTrader5 as mt5

    if not mt5.initialize():
        print(f"❌ MT5 initialization failed: {mt5.last_error()}")
        return False
    account = mt5.account_info()
    mt5_is_demo = account is not None and account.trade_mode == mt5.ACCOUNT_TRADE_MODE_DEMO
    mt5.shutdown()
    if account is None:
        print("❌ No account is logged in")
        return False
    print(f"📊 Account: {account.login} on {account.server}, {account.balance} {account.currency}")
    print("✅ Demo account" if mt5_is_demo else "⚠️  NOT A DEMO ACCOUNT: the bot will refuse to trade (DEMO_ONLY in settings.py)")
    return True

def test_symbol_access():
    """Test access to common trading symbols"""
    print("\n🔧 Testing symbol access...")
    
    try:
        import MetaTrader5 as mt5
        
        if not mt5.initialize():
            print("❌ Cannot initialize MT5 for symbol test")
            return False
        
        # Test common symbols
        test_symbols = ['EURUSD', 'GBPUSD', 'USDJPY', 'XAUUSD', 'AUDUSD']
        available_symbols = []
        
        for symbol in test_symbols:
            symbol_info = mt5.symbol_info(symbol)
            if symbol_info:
                # Try to enable symbol
                if not symbol_info.visible:
                    mt5.symbol_select(symbol, True)
                
                # Get current tick
                tick = mt5.symbol_info_tick(symbol)
                if tick:
                    available_symbols.append(symbol)
                    print(f"✅ {symbol}: Bid={tick.bid:.5f}, Ask={tick.ask:.5f}")
                else:
                    print(f"⚠️  {symbol}: Symbol info available but no tick data")
            else:
                print(f"❌ {symbol}: Not available")
        
        print(f"\n📊 Available symbols: {len(available_symbols)}/{len(test_symbols)}")
        
        mt5.shutdown()
        return len(available_symbols) > 0
        
    except Exception as e:
        print(f"❌ Error testing symbols: {e}")
        return False

def test_strategy_settings():
    """Check that the bot can read every strategy file"""
    print("\n🔧 Testing strategy settings...")

    project_root = Path(__file__).resolve().parent.parent
    sys.path.insert(0, str(project_root / "src"))
    from mt5_bot.settings import SYMBOLS
    from mt5_bot.strategy.config import missing_critical_params, parse_strategy_config

    all_valid = True
    for symbol in SYMBOLS:
        config = parse_strategy_config(project_root / "strategies" / f"sunrise_ogle_{symbol.lower()}.py", symbol)
        problem = config.get("error") or missing_critical_params(config)
        print(f"❌ {symbol}: {problem}" if problem else f"✅ {symbol}: Settings are complete")
        all_valid = all_valid and not problem
    return all_valid

def run_all_tests():
    """Run comprehensive MT5 setup tests"""
    print("🌅 MT5 Live Trading Bot - Setup Verification")
    print("=" * 55)
    
    tests = [
        ("Package Installation", test_mt5_installation),
        ("Terminal Connection", test_mt5_terminal),
        ("Account", test_account),
        ("Symbol Access", test_symbol_access),
        ("Strategy Settings", test_strategy_settings)
    ]
    
    results = []
    
    for test_name, test_func in tests:
        try:
            result = test_func()
            results.append((test_name, result))
        except Exception as e:
            print(f"❌ {test_name} failed with error: {e}")
            results.append((test_name, False))
    
    # Summary
    print("\n" + "=" * 55)
    print("📊 TEST SUMMARY")
    print("=" * 55)
    
    passed = 0
    for test_name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{test_name:<25} {status}")
        if result:
            passed += 1
    
    print(f"\n📈 Tests passed: {passed}/{len(results)}")
    
    if passed == len(results):
        print("🎉 All tests passed! Ready for MT5 live trading.")
    else:
        print("⚠️  Some tests failed. Please address issues before proceeding.")
        print("\n💡 Common solutions:")
        print("   - Install MetaTrader5 package: pip install MetaTrader5")
        print("   - Ensure MT5 terminal is running")
        print("   - Verify MT5 account is active and accessible")
        print("   - Check local strategies are available")
    
    return passed == len(results)

if __name__ == "__main__":
    # Run tests
    success = run_all_tests()
    
    if success:
        print("\n🚀 Next step: start the bot with 'python main.py' on a demo account")
    
    input("\nPress Enter to exit...")