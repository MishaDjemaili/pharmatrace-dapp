from __future__ import annotations

from app.services.audit_service import AuditService
from app.services.event_indexer import EventIndexer
from app.services.product_service import ProductService


class ReportService:
    """Create combined reports used by the frontend or admin tools."""

    def __init__(
        self,
        product_service: ProductService | None = None,
        audit_service: AuditService | None = None,
        event_indexer: EventIndexer | None = None,
    ) -> None:
        self.product_service = product_service or ProductService()
        self.audit_service = audit_service or AuditService(self.product_service)
        self.event_indexer = event_indexer or EventIndexer()

    def build_product_report(self, product_id: int) -> dict:
        product = self.product_service.get_product(product_id)
        tracking = self.product_service.get_tracking_history(product_id)
        audit = self.audit_service.audit_product(product_id)
        indexed_events = self.event_indexer.index_product_events(product_id)

        return {
            "product": product.model_dump(),
            "tracking": tracking.model_dump(),
            "audit": audit.model_dump(),
            "indexed_events": indexed_events,
            "summary": "Combined report generated through ReportService.",
        }
