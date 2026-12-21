import re
from decimal import Decimal

from pydantic import BaseModel, Field, field_validator


class CheckoutItem(BaseModel):
    product_id: int = Field(gt=0)
    quantity_kg: Decimal = Field(gt=0, max_digits=10, decimal_places=3)


class CheckoutRequest(BaseModel):
    items: list[CheckoutItem] = Field(min_length=1)
    customer_name: str = Field(min_length=2, max_length=120)
    mobile_number: str = Field(min_length=10, max_length=20)
    delivery_address: str = Field(min_length=5, max_length=2000)
    city: str = Field(min_length=2, max_length=120)
    state: str = Field(min_length=2, max_length=120)
    pin_code: str = Field(min_length=6, max_length=10)
    instructions: str | None = Field(default=None, max_length=2000)

    @field_validator("mobile_number")
    @classmethod
    def phone_is_valid(cls, value: str) -> str:
        value = value.strip()
        if not re.fullmatch(r"\+?[0-9][0-9\-\s]{8,18}", value):
            raise ValueError("Enter a valid mobile number")
        return value

    @field_validator("pin_code")
    @classmethod
    def pin_is_valid(cls, value: str) -> str:
        if not re.fullmatch(r"[0-9]{6,10}", value.strip()):
            raise ValueError("Enter a valid PIN code")
        return value.strip()
