"""Optional third-party imports, resolved once for the whole package.

The GUI still opens when a library is missing and tells the user what to
install, so each name falls back to ``None`` instead of raising.
"""

try:
    import MetaTrader5 as mt5
    import numpy as np
    import pandas as pd

    DEPENDENCIES_AVAILABLE = True
except ImportError:
    mt5 = np = pd = None  # type: ignore[assignment]
    DEPENDENCIES_AVAILABLE = False

try:
    import matplotlib.dates as mdates
    from matplotlib.backends.backend_tkagg import FigureCanvasTkAgg, NavigationToolbar2Tk
    from matplotlib.collections import PatchCollection
    from matplotlib.figure import Figure
    from matplotlib.patches import Rectangle

    MATPLOTLIB_AVAILABLE = True
except ImportError:
    mdates = FigureCanvasTkAgg = NavigationToolbar2Tk = None  # type: ignore[assignment,misc]
    Figure = PatchCollection = Rectangle = None  # type: ignore[assignment,misc]
    MATPLOTLIB_AVAILABLE = False

__all__ = [
    "DEPENDENCIES_AVAILABLE",
    "MATPLOTLIB_AVAILABLE",
    "Figure",
    "FigureCanvasTkAgg",
    "NavigationToolbar2Tk",
    "PatchCollection",
    "Rectangle",
    "mdates",
    "mt5",
    "np",
    "pd",
]
