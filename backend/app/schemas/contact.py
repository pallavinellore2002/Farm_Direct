from pydantic import BaseModel, EmailStr, Field


class ContactSupportRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr = Field(max_length=254)
    subject: str = Field(min_length=3, max_length=200)
    message: str = Field(min_length=10, max_length=5000)


class ContactSupportResponse(BaseModel):
    message: str
    delivered: bool
