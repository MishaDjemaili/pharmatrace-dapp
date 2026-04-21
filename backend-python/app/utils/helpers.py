from __future__ import annotations

from typing import Any


def is_valid_eth_address(value: str) -> bool:
    return isinstance(value, str) and value.startswith("0x") and len(value) == 42


def safe_dict_get(data: dict[str, Any], key: str, default: Any = None) -> Any:
    return data.get(key, default)
