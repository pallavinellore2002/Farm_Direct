
from datetime import datetime

from sqlalchemy import (
    String,
    Boolean,
    ForeignKey,
    Index,
    text,
)
from sqlalchemy.dialects.mysql import BIGINT, DATETIME, INTEGER
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ProductImage(Base):

    __tablename__ = "product_images"

    id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    product_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey(
            "products.id",
            name="fk_product_images_product",
            ondelete="CASCADE",
            onupdate="RESTRICT"
        ),
        nullable=False
    )

    image_url: Mapped[str] = mapped_column(
        String(2048),
        nullable=False
    )

    alt_text: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        default=None
    )

    is_primary: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("0")
    )

    display_order: Mapped[int] = mapped_column(
        INTEGER(unsigned=True),
        nullable=False,
        server_default=text("0")
    )

    created_at: Mapped[datetime] = mapped_column(
        DATETIME(fsp=6),
        nullable=False,
        server_default=text("CURRENT_TIMESTAMP(6)")
    )

    __table_args__ = (
        Index(
            "idx_product_images_product_primary",
            "product_id",
            "is_primary"
        ),
    )
