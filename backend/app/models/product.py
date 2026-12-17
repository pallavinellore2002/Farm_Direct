
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    String,
    Text,
    Boolean,
    ForeignKey,
    CheckConstraint,
    Index,
    text,
)
from sqlalchemy.dialects.mysql import BIGINT, DATETIME, DECIMAL
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.schema import FetchedValue

from app.database import Base


class Product(Base):

    __tablename__ = "products"

    id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    farmer_profile_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey(
            "farmer_profiles.id",
            name="fk_products_farmer_profile",
            ondelete="RESTRICT",
            onupdate="RESTRICT"
        ),
        nullable=False
    )

    category_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey(
            "categories.id",
            name="fk_products_category",
            ondelete="RESTRICT",
            onupdate="RESTRICT"
        ),
        nullable=False
    )

    product_name: Mapped[str] = mapped_column(
        String(160),
        nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
        default=None
    )

    price_per_kg: Mapped[Decimal] = mapped_column(
        DECIMAL(10, 2),
        nullable=False
    )

    available_quantity_kg: Mapped[Decimal] = mapped_column(
        DECIMAL(10, 3),
        nullable=False,
        server_default=text("0.000")
    )

    is_available: Mapped[bool] = mapped_column(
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
            "price_per_kg >= 0",
            name="chk_products_price_nonnegative"
        ),

        CheckConstraint(
            "available_quantity_kg >= 0",
            name="chk_products_quantity_nonnegative"
        ),

        Index(
            "idx_products_farmer_profile",
            "farmer_profile_id"
        ),

        Index(
            "idx_products_category_availability",
            "category_id",
            "is_available"
        ),
    )
