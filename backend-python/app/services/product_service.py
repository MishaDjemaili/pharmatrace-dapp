from __future__ import annotations

from app.schemas.product import ProductResponse
from app.schemas.tracking import TrackingEvent, TrackingHistoryResponse
from app.services.blockchain_reader import BlockchainReader


class ProductService:
    """Business logic for product and tracking reads."""

    def __init__(self, reader: BlockchainReader | None = None) -> None:
        self.reader = reader or BlockchainReader()

    def get_product(self, product_id: int) -> ProductResponse:
        product_data = self.reader.get_product_by_id(product_id)
        source = product_data.get("source", "unknown")

        notes = (
            "Product loaded from deployed SupplyChain contract on Sepolia."
            if source == "blockchain"
            else "Product response generated through placeholder fallback logic."
        )

        return ProductResponse(
            product_id=product_data["product_id"],
            name=product_data["name"],
            status=product_data["status"],
            current_owner=product_data["current_owner"],
            notes=notes,
        )

    def get_tracking_history(self, product_id: int) -> TrackingHistoryResponse:
        events = self.reader.get_product_events(product_id)
        history = [
            TrackingEvent(
                stage=event["stage"],
                actor=event["actor"],
                timestamp=event["timestamp"],
                tx_hash=event["tx_hash"],
            )
            for event in events
        ]

        notes = (
            "Tracking history loaded from on-chain events on Sepolia."
            if history and events[0].get("event_name") != "placeholder"
            else "Tracking history generated through placeholder fallback logic."
        )

        return TrackingHistoryResponse(
            product_id=product_id,
            history=history,
            notes=notes,
        )