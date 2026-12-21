
from typing import Literal

import re

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserCreate(BaseModel):

    name: str = Field(
        min_length=2,
        max_length=120
    )

    email: EmailStr

    phone_number: str = Field(
        min_length=10,
        max_length=20
    )

    password: str = Field(
        min_length=8,
        max_length=128
    )

    role: Literal["CUSTOMER", "FARMER"]

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, value: str) -> str:
        phone = value.strip()
        if not re.fullmatch(r"\+?[0-9][0-9\-\s]{8,18}", phone):
            raise ValueError("Enter a valid phone number")
        return phone


class UserResponse(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    phone_number: str
    role: Literal["CUSTOMER", "FARMER"]
    is_active: bool
