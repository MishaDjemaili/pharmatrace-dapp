from fastapi import APIRouter, HTTPException

from app.schemas.tracking import TrackingHistoryResponse
from app.services.product_service import ProductService

router = APIRouter(prefix="/tracking", tags=["tracking"])


@router.get(
    "/{product_id}/history",
    response_model=TrackingHistoryResponse,
    summary="Get product tracking history",
)
def get_tracking_history(product_id: int) -> TrackingHistoryResponse:
    if product_id <= 0:
        raise HTTPException(status_code=400, detail="product_id must be greater than 0")
    return ProductService().get_tracking_history(product_id)
