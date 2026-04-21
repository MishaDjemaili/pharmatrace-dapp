from fastapi import APIRouter, HTTPException

from app.schemas.product import ProductResponse
from app.services.product_service import ProductService

router = APIRouter(prefix="/products", tags=["products"])


@router.get("/{product_id}", response_model=ProductResponse, summary="Get product details")
def get_product(product_id: int) -> ProductResponse:
    if product_id <= 0:
        raise HTTPException(status_code=400, detail="product_id must be greater than 0")
    return ProductService().get_product(product_id)
