from decimal import Decimal, InvalidOperation
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.permissions import CurrentFarmer
from app.database import get_db
from app.models.category import Category
from app.models.farmer_profile import FarmerProfile
from app.models.order import Order
from app.models.order_delivery_detail import OrderDeliveryDetail
from app.models.order_item import OrderItem
from app.models.product import Product
from app.models.product_image import ProductImage
from app.schemas.order_item import OrderItemPriceProposal
from app.schemas.product import ProductCreate, ProductUpdate

router = APIRouter(prefix="/farmer", tags=["Farmer"])

IMAGE_SIGNATURES = {
    b"\xff\xd8\xff": ".jpg",
    b"\x89PNG\r\n\x1a\n": ".png",
    b"GIF87a": ".gif",
    b"GIF89a": ".gif",
    b"RIFF": ".webp",
}


def profile_for(user, db: Session) -> FarmerProfile:
    profile = db.scalar(select(FarmerProfile).where(FarmerProfile.user_id == user.id))
    if profile is None:
        raise HTTPException(status_code=409, detail="Farmer profile is not available")
    return profile


async def save_image(upload: UploadFile) -> str:
    if upload.content_type not in {"image/jpeg", "image/png", "image/gif", "image/webp"}:
        raise HTTPException(status_code=422, detail="Upload a JPG, PNG, GIF, or WEBP image")
    content = await upload.read(settings.max_upload_size_bytes + 1)
    if not content or len(content) > settings.max_upload_size_bytes:
        raise HTTPException(status_code=422, detail="Image must be between 1 byte and 5 MB")
    extension = next((suffix for signature, suffix in IMAGE_SIGNATURES.items() if content.startswith(signature)), None)
    if extension is None or (extension == ".webp" and content[8:12] != b"WEBP"):
        raise HTTPException(status_code=422, detail="The uploaded file is not a valid supported image")
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid4().hex}{extension}"
    (settings.upload_dir / filename).write_bytes(content)
    return f"/uploads/{filename}"


def farmer_product_payload(product: Product, category: Category, image: ProductImage | None) -> dict:
    return {
        "id": product.id, "product_name": product.product_name, "category_id": category.id,
        "category": category.name, "description": product.description,
        "price_per_kg": float(product.price_per_kg), "available_quantity_kg": float(product.available_quantity_kg),
        "is_available": product.is_available, "image_url": image.image_url if image else None,
    }


def product_rows(profile_id: int, db: Session):
    return db.execute(
        select(Product, Category, ProductImage)
        .join(Category, Product.category_id == Category.id)
        .outerjoin(ProductImage, (ProductImage.product_id == Product.id) & ProductImage.is_primary.is_(True))
        .where(Product.farmer_profile_id == profile_id)
        .order_by(Product.created_at.desc())
    ).all()


def get_owned_product(product_id: int, profile_id: int, db: Session, lock: bool = False) -> Product:
    statement = select(Product).where(Product.id == product_id, Product.farmer_profile_id == profile_id)
    if lock:
        statement = statement.with_for_update()
    product = db.scalar(statement)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.get("/products")
def my_products(current_user: CurrentFarmer, db: Session = Depends(get_db)):
    profile = profile_for(current_user, db)
    return [farmer_product_payload(*row) for row in product_rows(profile.id, db)]


@router.post("/products", status_code=status.HTTP_201_CREATED)
async def create_product(
    current_user: CurrentFarmer,
    product_name: str = Form(...), category_id: int = Form(...), description: str | None = Form(None),
    price_per_kg: str = Form(...), available_quantity_kg: str = Form(...), is_available: bool = Form(True),
    image: UploadFile = File(...), db: Session = Depends(get_db),
):
    profile = profile_for(current_user, db)
    try:
        data = ProductCreate.model_validate({"product_name": product_name, "category_id": category_id, "description": description, "price_per_kg": price_per_kg, "available_quantity_kg": available_quantity_kg, "is_available": is_available})
    except Exception as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    if db.get(Category, data.category_id) is None:
        raise HTTPException(status_code=422, detail="Choose an active product category")
    image_url = await save_image(image)
    try:
        product = Product(farmer_profile_id=profile.id, **data.model_dump())
        db.add(product)
        db.flush()
        db.add(ProductImage(product_id=product.id, image_url=image_url, alt_text=data.product_name, is_primary=True))
        db.commit(); db.refresh(product)
    except Exception:
        db.rollback(); raise
    category = db.get(Category, product.category_id)
    primary_image = db.scalar(select(ProductImage).where(ProductImage.product_id == product.id, ProductImage.is_primary.is_(True)))
    return farmer_product_payload(product, category, primary_image)


@router.patch("/products/{product_id}")
async def update_product(
    product_id: int, current_user: CurrentFarmer,
    product_name: str | None = Form(None), category_id: int | None = Form(None), description: str | None = Form(None),
    price_per_kg: str | None = Form(None), available_quantity_kg: str | None = Form(None), is_available: bool | None = Form(None),
    image: UploadFile | None = File(None), db: Session = Depends(get_db),
):
    profile = profile_for(current_user, db)
    product = get_owned_product(product_id, profile.id, db, lock=True)
    payload = {key: value for key, value in {"product_name": product_name, "category_id": category_id, "description": description, "price_per_kg": price_per_kg, "available_quantity_kg": available_quantity_kg, "is_available": is_available}.items() if value is not None}
    try:
        update = ProductUpdate.model_validate(payload)
    except Exception as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    if update.category_id is not None and db.get(Category, update.category_id) is None:
        raise HTTPException(status_code=422, detail="Choose an active product category")
    for key, value in update.model_dump(exclude_unset=True).items():
        setattr(product, key, value)
    if image:
        image_url = await save_image(image)
        primary = db.scalar(select(ProductImage).where(ProductImage.product_id == product.id, ProductImage.is_primary.is_(True)).with_for_update())
        if primary:
            primary.image_url, primary.alt_text = image_url, product.product_name
        else:
            db.add(ProductImage(product_id=product.id, image_url=image_url, alt_text=product.product_name, is_primary=True))
    db.commit(); db.refresh(product)
    category = db.get(Category, product.category_id)
    primary = db.scalar(select(ProductImage).where(ProductImage.product_id == product.id, ProductImage.is_primary.is_(True)))
    return farmer_product_payload(product, category, primary)


@router.patch("/products/{product_id}/stock")
def change_stock(product_id: int, payload: dict, current_user: CurrentFarmer, db: Session = Depends(get_db)):
    profile = profile_for(current_user, db)
    try:
        delta = Decimal(str(payload.get("quantity_delta")))
    except (InvalidOperation, TypeError):
        raise HTTPException(status_code=422, detail="quantity_delta must be a valid number")
    product = get_owned_product(product_id, profile.id, db, lock=True)
    new_quantity = product.available_quantity_kg + delta
    if new_quantity < 0:
        raise HTTPException(status_code=422, detail="Stock cannot be less than zero")
    product.available_quantity_kg = new_quantity
    db.commit(); db.refresh(product)
    return {"id": product.id, "available_quantity_kg": float(product.available_quantity_kg)}


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(product_id: int, current_user: CurrentFarmer, db: Session = Depends(get_db)):
    profile = profile_for(current_user, db)
    product = get_owned_product(product_id, profile.id, db, lock=True)
    has_history = db.scalar(select(OrderItem.id).where(OrderItem.product_id == product.id).limit(1))
    if has_history:
        product.is_available = False
        db.commit()
        return
    db.delete(product); db.commit()


@router.get("/orders")
def farmer_orders(current_user: CurrentFarmer, db: Session = Depends(get_db)):
    profile = profile_for(current_user, db)
    orders = db.scalars(select(Order).where(Order.farmer_profile_id == profile.id).order_by(Order.created_at.desc())).all()
    result = []
    for order in orders:
        delivery = db.scalar(select(OrderDeliveryDetail).where(OrderDeliveryDetail.order_id == order.id))
        items = db.scalars(select(OrderItem).where(OrderItem.order_id == order.id)).all()
        result.append({"id": order.id, "status": order.status, "customer_id": order.customer_id, "created_at": order.created_at, "delivery": delivery and {"customer_name": delivery.customer_name, "mobile_number": delivery.mobile_number, "delivery_address": delivery.delivery_address, "city": delivery.city, "state": delivery.state, "pin_code": delivery.pin_code, "instructions": delivery.instructions}, "items": [{"id": item.id, "product_name": item.product_name_snapshot, "quantity_kg": float(item.quantity_kg), "quoted_unit_price": float(item.quoted_unit_price), "proposed_unit_price": float(item.proposed_unit_price) if item.proposed_unit_price is not None else None, "final_unit_price": float(item.final_unit_price) if item.final_unit_price is not None else None, "line_total": float(item.line_total) if item.line_total is not None else None, "status": item.status} for item in items]})
    return result


@router.post("/orders/{order_id}/items/{item_id}/propose-price")
def propose_item_price(order_id: int, item_id: int, payload: OrderItemPriceProposal, current_user: CurrentFarmer, db: Session = Depends(get_db)):
    profile = profile_for(current_user, db)
    order = db.scalar(select(Order).where(Order.id == order_id, Order.farmer_profile_id == profile.id).with_for_update())
    if order is None: raise HTTPException(status_code=404, detail="Order not found")
    if order.status != "PENDING_FARMER_REVIEW": raise HTTPException(status_code=409, detail="Price can only be proposed while the order is awaiting farmer review")
    item = db.scalar(select(OrderItem).where(OrderItem.id == item_id, OrderItem.order_id == order.id).with_for_update())
    if item is None: raise HTTPException(status_code=404, detail="Order item not found")
    if item.status != "PENDING": raise HTTPException(status_code=409, detail="Price can only be proposed on pending items")
    item.proposed_unit_price = payload.proposed_unit_price
    item.status = "AWAITING_PRICE_CONFIRMATION"
    order.status = "AWAITING_CUSTOMER_CONFIRMATION"
    db.commit(); db.refresh(item); db.refresh(order)
    return {"id": item.id, "order_id": order.id, "proposed_unit_price": float(item.proposed_unit_price), "quoted_unit_price": float(item.quoted_unit_price), "item_status": item.status, "order_status": order.status}


@router.post("/orders/{order_id}/accept")
def accept_order(order_id: int, current_user: CurrentFarmer, db: Session = Depends(get_db)):
    profile = profile_for(current_user, db)
    order = db.scalar(select(Order).where(Order.id == order_id, Order.farmer_profile_id == profile.id).with_for_update())
    if order is None: raise HTTPException(status_code=404, detail="Order not found")
    if order.status != "PENDING_FARMER_REVIEW": raise HTTPException(status_code=409, detail="Only pending orders can be accepted")
    awaiting = db.scalar(select(OrderItem.id).where(OrderItem.order_id == order.id, OrderItem.status == "AWAITING_PRICE_CONFIRMATION").limit(1))
    if awaiting is not None: raise HTTPException(status_code=409, detail="Order has items awaiting customer price confirmation")
    items = db.scalars(select(OrderItem).where(OrderItem.order_id == order.id, OrderItem.status.in_(["PENDING", "PRICE_CONFIRMED"])).with_for_update()).all()
    if not items: raise HTTPException(status_code=409, detail="Order has no eligible items to accept")
    products = {item.product_id: db.scalar(select(Product).where(Product.id == item.product_id).with_for_update()) for item in items}
    for item in items:
        product = products[item.product_id]
        if product is None or not product.is_available or product.available_quantity_kg < item.quantity_kg:
            db.rollback(); raise HTTPException(status_code=409, detail=f"Insufficient stock for {item.product_name_snapshot}")
    for item in items:
        product = products[item.product_id]
        product.available_quantity_kg -= item.quantity_kg
        unit_price = item.final_unit_price if item.status == "PRICE_CONFIRMED" else item.quoted_unit_price
        item.final_unit_price = unit_price
        item.line_total = item.quantity_kg * unit_price
        item.status = "ACCEPTED"
    order.status = "ACCEPTED"; db.commit(); db.refresh(order)
    return {"id": order.id, "status": order.status}


@router.post("/orders/{order_id}/reject")
def reject_order(order_id: int, current_user: CurrentFarmer, db: Session = Depends(get_db)):
    profile = profile_for(current_user, db)
    order = db.scalar(select(Order).where(Order.id == order_id, Order.farmer_profile_id == profile.id).with_for_update())
    if order is None: raise HTTPException(status_code=404, detail="Order not found")
    if order.status != "PENDING_FARMER_REVIEW": raise HTTPException(status_code=409, detail="Only pending orders can be rejected")
    for item in db.scalars(select(OrderItem).where(OrderItem.order_id == order.id).with_for_update()):
        if item.status == "PENDING": item.status = "REJECTED"
    order.status = "REJECTED"; db.commit()
    return {"id": order.id, "status": order.status}


@router.post("/orders/{order_id}/items/{item_id}/cancel")
def cancel_accepted_item(order_id: int, item_id: int, current_user: CurrentFarmer, db: Session = Depends(get_db)):
    profile = profile_for(current_user, db)
    order = db.scalar(select(Order).where(Order.id == order_id, Order.farmer_profile_id == profile.id).with_for_update())
    item = db.scalar(select(OrderItem).where(OrderItem.id == item_id, OrderItem.order_id == order_id).with_for_update()) if order else None
    if item is None: raise HTTPException(status_code=404, detail="Order item not found")
    if item.status != "ACCEPTED": raise HTTPException(status_code=409, detail="Only accepted items can be cancelled by a farmer")
    product = db.scalar(select(Product).where(Product.id == item.product_id).with_for_update())
    if product is None: raise HTTPException(status_code=409, detail="Product is unavailable")
    product.available_quantity_kg += item.quantity_kg; item.status = "CANCELLED"
    remaining = db.scalar(select(OrderItem.id).where(OrderItem.order_id == order.id, OrderItem.status == "ACCEPTED").limit(1))
    if remaining is None: order.status = "CANCELLED"
    db.commit()
    return {"id": item.id, "status": item.status}
