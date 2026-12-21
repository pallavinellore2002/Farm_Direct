from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.permissions import AuthenticatedUser, CurrentCustomer
from app.database import get_db
from app.models.category import Category
from app.models.farmer_profile import FarmerProfile
from app.models.product import Product
from app.models.product_image import ProductImage
from app.models.user import User

router = APIRouter(prefix="/customer", tags=["Customer catalog"])


def product_payload(product: Product, category: Category, farmer: FarmerProfile, user: User, image: ProductImage | None) -> dict:
    return {
        "id": product.id,
        "product_name": product.product_name,
        "description": product.description,
        "price_per_kg": float(product.price_per_kg),
        "available_quantity_kg": float(product.available_quantity_kg),
        "is_available": product.is_available and product.available_quantity_kg > Decimal("0"),
        "category_id": category.id,
        "category": category.name,
        "farmer_name": farmer.farm_name or user.name,
        "farmer_id": farmer.id,
        "image_url": image.image_url if image else None,
    }


def product_statement():
    return (
        select(Product, Category, FarmerProfile, User, ProductImage)
        .join(Category, Product.category_id == Category.id)
        .join(FarmerProfile, Product.farmer_profile_id == FarmerProfile.id)
        .join(User, FarmerProfile.user_id == User.id)
        .outerjoin(ProductImage, (ProductImage.product_id == Product.id) & ProductImage.is_primary.is_(True))
    )


@router.get("/categories")
def list_categories(current_user: AuthenticatedUser, db: Session = Depends(get_db)):
    return [{"id": row.id, "name": row.name} for row in db.scalars(select(Category).where(Category.is_active.is_(True)).order_by(Category.name)).all()]


@router.get("/products")
def list_products(
    current_user: CurrentCustomer,
    search: str | None = Query(default=None, max_length=160),
    category_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    statement = product_statement().where(Product.is_available.is_(True), Product.available_quantity_kg > 0, Category.is_active.is_(True), ProductImage.id.is_not(None))
    if search:
        statement = statement.where(or_(Product.product_name.ilike(f"%{search.strip()}%"), Product.description.ilike(f"%{search.strip()}%")))
    if category_id:
        statement = statement.where(Product.category_id == category_id)
    return [product_payload(*row) for row in db.execute(statement.order_by(Product.created_at.desc())).all()]


@router.get("/products/{product_id}")
def product_details(product_id: int, current_user: CurrentCustomer, db: Session = Depends(get_db)):
    row = db.execute(product_statement().where(Product.id == product_id, Product.is_available.is_(True), Product.available_quantity_kg > 0, ProductImage.id.is_not(None))).one_or_none()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product is unavailable")
    return product_payload(*row)
