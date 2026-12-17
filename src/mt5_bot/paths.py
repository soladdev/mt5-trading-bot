"""File locations, for both a source checkout and the PyInstaller build."""

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]


def resource_path(relative_path: str) -> Path:
    """Locate a bundled file such as a strategy or config file.

    The working directory wins so users can override bundled files, then the
    PyInstaller bundle, then the source checkout. If the file is nowhere, the
    working-directory path is returned so errors name a sensible location.
    """
    override = Path.cwd() / relative_path
    candidates = [override]
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        candidates.append(Path(sys._MEIPASS) / relative_path)
    candidates.append(PROJECT_ROOT / relative_path)
    return next((path for path in candidates if path.exists()), override)


def log_dir() -> Path:
    """Return the ``logs`` folder in the working directory, creating it if needed."""
    path = Path.cwd() / "logs"
    path.mkdir(exist_ok=True)
    return path
