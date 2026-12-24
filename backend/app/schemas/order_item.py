
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


OrderItemStatus = Literal[
    "PENDING",
    "AWAITING_PRICE_CONFIRMATION",
    "PRICE_CONFIRMED",
    "ACCEPTED",
    "REJECTED",
    "CANCELLED",
    "COMPLETED",
]


class OrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity_kg: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=3
    )


class OrderItemPriceProposal(BaseModel):
    proposed_unit_price: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2
    )
    reason: str | None = Field(default=None, max_length=500)


class OrderItemPriceDecision(BaseModel):
    accepted: bool


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_id: int
    product_id: int
    product_name_snapshot: str
    quantity_kg: Decimal
    quoted_unit_price: Decimal
    proposed_unit_price: Decimal | None
    final_unit_price: Decimal | None
    line_total: Decimal | None
    status: OrderItemStatus
    created_at: datetime
    updated_at: datetime
