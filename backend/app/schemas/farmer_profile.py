
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class FarmerProfileCreate(BaseModel):

    farm_name: str = Field(
        min_length=2,
        max_length=160
    )

    description: str | None = Field(
        default=None,
        max_length=2000
    )

    location: str = Field(
        min_length=2,
        max_length=255
    )


class FarmerProfileUpdate(BaseModel):

    farm_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=160
    )

    description: str | None = Field(
        default=None,
        max_length=2000
    )

    location: str | None = Field(
        default=None,
        min_length=2,
        max_length=255
    )


class FarmerProfileResponse(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    farm_name: str
    description: str | None
    location: str
    created_at: datetime
    updated_at: datetime
