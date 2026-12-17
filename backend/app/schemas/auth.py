
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"


class EmailVerificationRequest(BaseModel):
    token: str = Field(min_length=32, max_length=512)


class ResendVerificationRequest(BaseModel):
    email: EmailStr


class CurrentUserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    phone_number: str
    role: Literal["CUSTOMER", "FARMER"]
    email_verified_at: datetime | None
    is_active: bool
