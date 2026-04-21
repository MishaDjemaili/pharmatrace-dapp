from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from web3 import Web3

from app.config import get_settings


class BlockchainReader:
    """Read-only helper for interacting with the deployed SupplyChain contract."""

    def __init__(self, rpc_url: str | None = None) -> None:
        settings = get_settings()
        self.rpc_url = rpc_url or settings.blockchain_rpc_url
        self.expected_chain_id = settings.blockchain_chain_id
        self.contract_address = settings.contract_address
        self.contract_abi_path = settings.contract_abi_path
        self.w3 = Web3(Web3.HTTPProvider(self.rpc_url)) if self.rpc_url else None
        self.contract = self._load_contract()

    def is_connected(self) -> bool:
        if self.w3 is None:
            return False
        try:
            return bool(self.w3.is_connected())
        except Exception:
            return False

    def get_chain_id(self) -> int | None:
        if self.w3 is None:
            return None
        try:
            return int(self.w3.eth.chain_id)
        except Exception:
            return None

    def get_network_info(self) -> dict[str, Any]:
        actual_chain_id = self.get_chain_id()
        return {
            "rpc_url_configured": bool(self.rpc_url),
            "connected": self.is_connected(),
            "expected_chain_id": self.expected_chain_id,
            "actual_chain_id": actual_chain_id,
            "contract_address": self.contract_address,
            "contract_loaded": self.contract is not None,
        }

    def _resolve_abi_file(self) -> Path | None:
        if not self.contract_abi_path:
            return None

        raw_path = Path(self.contract_abi_path)
        if raw_path.is_absolute():
            return raw_path if raw_path.exists() else None

        backend_root = Path(__file__).resolve().parents[2]
        candidate = (backend_root / raw_path).resolve()
        return candidate if candidate.exists() else None

    def _load_abi(self) -> list[dict[str, Any]] | None:
        abi_file = self._resolve_abi_file()
        if abi_file is None:
            return None

        try:
            payload = json.loads(abi_file.read_text(encoding="utf-8"))
        except Exception:
            return None

        if isinstance(payload, dict) and "abi" in payload:
            return payload["abi"]

        if isinstance(payload, list):
            return payload

        return None

    def _load_contract(self):
        if self.w3 is None or not self.contract_address:
            return None

        try:
            checksum_address = Web3.to_checksum_address(self.contract_address)
        except Exception:
            return None

        abi = self._load_abi()
        if abi is None:
            return None

        try:
            return self.w3.eth.contract(address=checksum_address, abi=abi)
        except Exception:
            return None

    def contract_ready(self) -> bool:
        return self.contract is not None and self.is_connected()

    def get_product_by_id(self, product_id: int) -> dict[str, Any]:
        if self.contract_ready():
            try:
                product = self.contract.functions.getProduct(product_id).call()
                return self._normalise_product_tuple(product)
            except Exception:
                pass

        return {
            "product_id": product_id,
            "name": f"Medicine Batch {product_id}",
            "status": "registered",
            "current_owner": "0x0000000000000000000000000000000000000000",
            "metadata_hash": "",
            "manufacturer": "0x0000000000000000000000000000000000000000",
            "created_at": None,
            "updated_at": None,
            "source": "placeholder",
        }

    def get_product_events(self, product_id: int) -> list[dict[str, Any]]:
        if not self.contract_ready():
            return [
                {
                    "stage": "registered",
                    "actor": "manufacturer",
                    "timestamp": None,
                    "tx_hash": None,
                    "event_name": "placeholder",
                }
            ]

        def safe_logs(event_factory):
            try:
                return event_factory().get_logs(
                    from_block=0,
                    to_block="latest",
                    argument_filters={"productId": product_id},
                )
            except Exception:
                return []

        registered_logs = safe_logs(self.contract.events.ProductRegistered)
        state_logs = safe_logs(self.contract.events.ProductStateChanged)
        ownership_logs = safe_logs(self.contract.events.ProductOwnershipTransferred)

        state_map = {
            0: "registered",
            1: "manufactured",
            2: "in_transit",
            3: "delivered_to_retailer",
            4: "sold",
            5: "recalled",
        }

        events: list[dict[str, Any]] = []

        for log in registered_logs:
            events.append(
                {
                    "stage": "registered",
                    "actor": log["args"]["manufacturer"],
                    "timestamp": self._safe_block_timestamp(log["blockNumber"]),
                    "tx_hash": log["transactionHash"].hex(),
                    "event_name": "ProductRegistered",
                }
            )

        for log in state_logs:
            raw_state = int(log["args"]["newState"])
            events.append(
                {
                    "stage": state_map.get(raw_state, f"unknown_{raw_state}"),
                    "actor": log["args"]["updatedBy"],
                    "timestamp": self._safe_block_timestamp(log["blockNumber"]),
                    "tx_hash": log["transactionHash"].hex(),
                    "event_name": "ProductStateChanged",
                }
            )

        for log in ownership_logs:
            events.append(
                {
                    "stage": "ownership_transferred",
                    "actor": log["args"]["newOwner"],
                    "timestamp": self._safe_block_timestamp(log["blockNumber"]),
                    "tx_hash": log["transactionHash"].hex(),
                    "event_name": "ProductOwnershipTransferred",
                }
            )

        events.sort(key=lambda event: (event["timestamp"] or "", event["tx_hash"] or ""))

        if events:
            return events

        return [
            {
                "stage": "registered",
                "actor": "manufacturer",
                "timestamp": None,
                "tx_hash": None,
                "event_name": "placeholder",
            }
        ]

    def _safe_block_timestamp(self, block_number: int) -> str | None:
        if self.w3 is None:
            return None

        try:
            block = self.w3.eth.get_block(block_number)
            ts = int(block["timestamp"])
            from datetime import datetime, timezone

            return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat()
        except Exception:
            return None

    def _normalise_product_tuple(self, product: Any) -> dict[str, Any]:
        state_map = {
            0: "registered",
            1: "manufactured",
            2: "in_transit",
            3: "delivered_to_retailer",
            4: "sold",
            5: "recalled",
        }

        return {
            "product_id": int(product[0]),
            "name": str(product[1]),
            "metadata_hash": str(product[2]),
            "manufacturer": str(product[3]),
            "current_owner": str(product[4]),
            "status": state_map.get(int(product[5]), f"unknown_{product[5]}"),
            "created_at": int(product[6]) if product[6] is not None else None,
            "updated_at": int(product[7]) if product[7] is not None else None,
            "exists": bool(product[8]),
            "source": "blockchain",
        }