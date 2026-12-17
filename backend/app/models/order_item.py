
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    String,
    ForeignKey,
    CheckConstraint,
    Index,
    text,
)
from sqlalchemy.dialects.mysql import BIGINT, DATETIME, DECIMAL
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.schema import FetchedValue

from app.database import Base


class OrderItem(Base):

    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    order_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey(
            "orders.id",
            name="fk_order_items_order",
            ondelete="RESTRICT",
            onupdate="RESTRICT"
        ),
        nullable=False
    )

    product_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey(
            "products.id",
            name="fk_order_items_product",
            ondelete="RESTRICT",
            onupdate="RESTRICT"
        ),
        nullable=False
    )

    product_name_snapshot: Mapped[str] = mapped_column(
        String(160),
        nullable=False
    )

    quantity_kg: Mapped[Decimal] = mapped_column(
        DECIMAL(10, 3),
        nullable=False
    )

    quoted_unit_price: Mapped[Decimal] = mapped_column(
        DECIMAL(10, 2),
        nullable=False
    )

    proposed_unit_price: Mapped[Decimal | None] = mapped_column(
        DECIMAL(10, 2),
        nullable=True,
        default=None
    )

    final_unit_price: Mapped[Decimal | None] = mapped_column(
        DECIMAL(10, 2),
        nullable=True,
        default=None
    )

    line_total: Mapped[Decimal | None] = mapped_column(
        DECIMAL(12, 2),
        nullable=True,
        default=None
    )

    status: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        server_default=text("'PENDING'")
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
            "quantity_kg > 0",
            name="chk_order_items_quantity"
        ),

        CheckConstraint(
            "quoted_unit_price >= 0",
            name="chk_order_items_quoted_price"
        ),

        CheckConstraint(
            "proposed_unit_price IS NULL OR proposed_unit_price >= 0",
            name="chk_order_items_proposed_price"
        ),

        CheckConstraint(
            "final_unit_price IS NULL OR final_unit_price >= 0",
            name="chk_order_items_final_price"
        ),

        CheckConstraint(
            "line_total IS NULL OR line_total >= 0",
            name="chk_order_items_line_total"
        ),

        CheckConstraint(
            """
            status IN (
                'PENDING',
                'AWAITING_PRICE_CONFIRMATION',
                'PRICE_CONFIRMED',
                'ACCEPTED',
                'REJECTED',
                'CANCELLED',
                'COMPLETED'
            )
            """,
            name="chk_order_items_status"
        ),

        Index(
            "idx_order_items_order",
            "order_id"
        ),

        Index(
            "idx_order_items_product",
            "product_id"
        ),

        Index(
            "idx_order_items_status",
            "status"
        ),
    )
