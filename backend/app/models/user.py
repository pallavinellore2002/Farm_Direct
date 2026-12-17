from datetime import datetime
from sqlalchemy import (
    String,
    Boolean,
    CheckConstraint,
    Index,
    text,
)
from sqlalchemy.dialects.mysql import BIGINT, DATETIME
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.schema import FetchedValue

from app.database import Base


class User(Base):

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    name: Mapped[str] = mapped_column(
        String(120),
        nullable=False
    )

    email: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        unique=True
    )

    normalized_email: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        unique=True
    )

    phone_number: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    role: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    email_verified_at: Mapped[datetime | None] = mapped_column(
        DATETIME(fsp=6),
        nullable=True,
        default=None
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("1")
    )

    created_at: Mapped[datetime] = mapped_column(
        DATETIME(fsp=6),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP(6)")
    )

    updated_at: Mapped[datetime] = mapped_column(
        DATETIME(fsp=6),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP(6)"),
        server_onupdate=FetchedValue()
    )

    __table_args__ = (
        CheckConstraint(
            "role IN ('CUSTOMER', 'FARMER')",
            name="chk_users_role"
        ),

        Index(
            "idx_users_phone_number",
            "phone_number"
        ),

        Index(
            "idx_users_role_active",
            "role",
            "is_active"
        ),
    )
