from __future__ import annotations

from app.schemas.audit import AuditResponse
from app.services.product_service import ProductService


class AuditService:
    """Validation and audit logic for the product lifecycle."""

    def __init__(self, product_service: ProductService | None = None) -> None:
        self.product_service = product_service or ProductService()

    def audit_product(self, product_id: int) -> AuditResponse:
        tracking = self.product_service.get_tracking_history(product_id)
        issues: list[str] = []

        if not tracking.history:
            issues.append("No lifecycle events found for the requested product.")

        is_valid = len(issues) == 0
        risk_level = "low" if is_valid else "high"

        return AuditResponse(
            product_id=product_id,
            is_valid=is_valid,
            risk_level=risk_level,
            issues=issues,
            notes="Audit generated through AuditService.",
        )
