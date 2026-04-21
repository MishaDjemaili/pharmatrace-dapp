from typing import List, Optional

from pydantic import BaseModel, Field


class TrackingEvent(BaseModel):
    stage: str = Field(..., min_length=1, description="Lifecycle stage name")
    actor: str = Field(..., min_length=1, description="Actor responsible for the transition")
    timestamp: Optional[str] = Field(None, description="ISO 8601 timestamp of the event")
    tx_hash: Optional[str] = Field(None, description="Blockchain transaction hash")


class TrackingHistoryResponse(BaseModel):
    product_id: int = Field(..., gt=0, description="Unique product identifier")
    history: List[TrackingEvent] = Field(default_factory=list, description="Ordered lifecycle events")
    notes: str = Field(..., min_length=1, description="Additional tracking information")
