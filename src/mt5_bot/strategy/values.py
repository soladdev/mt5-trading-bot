"""Convert raw strategy-file text (always strings) into typed values."""

import re
from typing import Any

_NUMBER = re.compile(r"\d+(?:\.\d+)?")
_TRUE_WORDS = {"true", "1", "yes", "on"}


def to_float(value: Any, default: float = 1.5) -> float:
    """Return the first number in ``value``, ignoring any sign."""
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        match = _NUMBER.search(value)
        if match:
            return float(match.group())
    return default


def to_int(value: Any, default: int = 18) -> int:
    """Return the first number in ``value`` truncated to an integer."""
    return int(to_float(value, default))


def to_bool(value: Any) -> bool:
    """Return True for true/1/yes/on in any letter case."""
    if isinstance(value, str):
        return value.lower() in _TRUE_WORDS
    return bool(value)
