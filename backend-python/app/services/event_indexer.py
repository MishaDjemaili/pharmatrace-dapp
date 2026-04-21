from __future__ import annotations

from typing import Any

from app.services.blockchain_reader import BlockchainReader


class EventIndexer:
    """
    Placeholder event indexing service.

    In a later iteration, this service can:
    - poll blockchain events
    - normalise event payloads
    - persist them to an off-chain database
    """

    def __init__(self, reader: BlockchainReader | None = None) -> None:
        self.reader = reader or BlockchainReader()

    def index_product_events(self, product_id: int) -> list[dict[str, Any]]:
        """
        Fetch and return placeholder indexed events.
        """
        events = self.reader.get_product_events(product_id)

        return [
            {
                "product_id": product_id,
                "event_type": event["stage"],
                "actor": event["actor"],
                "timestamp": event["timestamp"],
                "tx_hash": event["tx_hash"],
            }
            for event in events
        ]
