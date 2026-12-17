
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, HttpUrl


class ProductImageCreate(BaseModel):
    image_url: HttpUrl
    alt_text: str | None = Field(default=None, max_length=255)
    is_primary: bool = False
    display_order: int = Field(default=0, ge=0)


class ProductImageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    image_url: str
    alt_text: str | None
    is_primary: bool
    display_order: int
    created_at: datetime
