from pydantic import BaseModel, Field


class ProductResponse(BaseModel):
    product_id: int = Field(..., gt=0, description="Unique product identifier")
    name: str = Field(..., min_length=1, description="Product display name")
    status: str = Field(..., min_length=1, description="Current lifecycle status")
    current_owner: str = Field(..., min_length=1, description="Current blockchain owner address")
    notes: str = Field(..., min_length=1, description="Additional product information")
