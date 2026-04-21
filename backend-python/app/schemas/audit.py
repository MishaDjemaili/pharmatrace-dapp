from typing import List

from pydantic import BaseModel, Field


class AuditResponse(BaseModel):
    product_id: int = Field(..., gt=0, description="Unique product identifier")
    is_valid: bool = Field(..., description="Whether the lifecycle passes audit checks")
    risk_level: str = Field(..., min_length=1, description="Risk classification")
    issues: List[str] = Field(default_factory=list, description="List of audit findings")
    notes: str = Field(..., min_length=1, description="Additional audit information")
