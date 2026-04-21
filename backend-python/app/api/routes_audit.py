from fastapi import APIRouter, HTTPException

from app.schemas.audit import AuditResponse
from app.services.audit_service import AuditService

router = APIRouter(prefix="/audit", tags=["audit"])


@router.get("/{product_id}", response_model=AuditResponse, summary="Audit a product lifecycle")
def audit_product(product_id: int) -> AuditResponse:
    if product_id <= 0:
        raise HTTPException(status_code=400, detail="product_id must be greater than 0")
    return AuditService().audit_product(product_id)
