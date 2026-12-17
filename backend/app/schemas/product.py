
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class ProductCreate(BaseModel):
    product_name: str = Field(min_length=2, max_length=160)
    category_id: int = Field(gt=0)
    description: str | None = Field(default=None, max_length=2000)
    price_per_kg: Decimal = Field(
        ge=0,
        max_digits=10,
        decimal_places=2
    )
    available_quantity_kg: Decimal = Field(
        ge=0,
        max_digits=10,
        decimal_places=3
    )
    is_available: bool = True


class ProductUpdate(BaseModel):
    product_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=160
    )
    category_id: int | None = Field(default=None, gt=0)
    description: str | None = Field(default=None, max_length=2000)
    price_per_kg: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=10,
        decimal_places=2
    )
    available_quantity_kg: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=10,
        decimal_places=3
    )
    is_available: bool | None = None


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    farmer_profile_id: int
    category_id: int
    product_name: str
    description: str | None
    price_per_kg: Decimal
    available_quantity_kg: Decimal
    is_available: bool
    created_at: datetime
    updated_at: datetime
