"""Start the bot from a source checkout: ``python main.py``."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

from mt5_bot.gui.app import main  # noqa: E402

if __name__ == "__main__":
    main()
