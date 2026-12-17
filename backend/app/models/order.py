
from datetime import datetime

from sqlalchemy import (
    String,
    ForeignKey,
    CheckConstraint,
    Index,
    text,
)
from sqlalchemy.dialects.mysql import BIGINT, DATETIME
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.schema import FetchedValue

from app.database import Base


class Order(Base):

    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    customer_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey(
            "users.id",
            name="fk_orders_customer",
            ondelete="RESTRICT",
            onupdate="RESTRICT"
        ),
        nullable=False
    )

    farmer_profile_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey(
            "farmer_profiles.id",
            name="fk_orders_farmer_profile",
            ondelete="RESTRICT",
            onupdate="RESTRICT"
        ),
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        server_default=text("'PENDING_FARMER_REVIEW'")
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
            """
            status IN (
                'PENDING_FARMER_REVIEW',
                'AWAITING_CUSTOMER_CONFIRMATION',
                'ACCEPTED',
                'REJECTED',
                'CANCELLED',
                'COMPLETED'
            )
            """,
            name="chk_orders_status"
        ),

        Index(
            "idx_orders_customer_created",
            "customer_id",
            "created_at"
        ),

        Index(
            "idx_orders_farmer_status_created",
            "farmer_profile_id",
            "status",
            "created_at"
        ),
    )
