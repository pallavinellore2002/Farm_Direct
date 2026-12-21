from collections import defaultdict
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.permissions import CurrentCustomer
from app.database import get_db
from app.models.order import Order
from app.models.order_delivery_detail import OrderDeliveryDetail
from app.models.order_item import OrderItem
from app.models.product import Product
from app.schemas.checkout import CheckoutRequest

router = APIRouter(prefix="/customer", tags=["Customer orders"])


@router.post("/checkout", status_code=status.HTTP_201_CREATED)
def checkout(request: CheckoutRequest, current_user: CurrentCustomer, db: Session = Depends(get_db)):
    """Create one pending order per farmer. Pending orders deliberately do not reserve stock."""
    requested_quantities: dict[int, Decimal] = defaultdict(Decimal)
    for item in request.items:
        requested_quantities[item.product_id] += item.quantity_kg
    try:
        products = {}
        for product_id, quantity in requested_quantities.items():
            product = db.scalar(select(Product).where(Product.id == product_id).with_for_update())
            if product is None or not product.is_available:
                raise HTTPException(status_code=409, detail=f"Product {product_id} is no longer available")
            if product.available_quantity_kg < quantity:
                raise HTTPException(status_code=409, detail=f"Requested quantity exceeds current stock for {product.product_name}")
            products[product_id] = product
        grouped: dict[int, list[tuple[Product, Decimal]]] = defaultdict(list)
        for product_id, quantity in requested_quantities.items():
            product = products[product_id]
            grouped[product.farmer_profile_id].append((product, quantity))
        created_orders = []
        for farmer_profile_id, items in grouped.items():
            order = Order(customer_id=current_user.id, farmer_profile_id=farmer_profile_id, status="PENDING_FARMER_REVIEW")
            db.add(order); db.flush()
            db.add(OrderDeliveryDetail(order_id=order.id, customer_name=request.customer_name.strip(), mobile_number=request.mobile_number, delivery_address=request.delivery_address.strip(), city=request.city.strip(), state=request.state.strip(), pin_code=request.pin_code, instructions=request.instructions.strip() if request.instructions else None))
            for product, quantity in items:
                db.add(OrderItem(order_id=order.id, product_id=product.id, product_name_snapshot=product.product_name, quantity_kg=quantity, quoted_unit_price=product.price_per_kg, status="PENDING"))
            created_orders.append({"id": order.id, "farmer_profile_id": farmer_profile_id, "status": order.status})
        db.commit()
        return {"message": "Orders placed for farmer review", "orders": created_orders}
    except HTTPException:
        db.rollback(); raise
    except Exception:
        db.rollback(); raise


@router.get("/orders")
def customer_orders(current_user: CurrentCustomer, db: Session = Depends(get_db)):
    orders = db.scalars(select(Order).where(Order.customer_id == current_user.id).order_by(Order.created_at.desc())).all()
    return [{"id": order.id, "status": order.status, "farmer_profile_id": order.farmer_profile_id, "created_at": order.created_at, "items": [{"id": item.id, "product_name": item.product_name_snapshot, "quantity_kg": float(item.quantity_kg), "quoted_unit_price": float(item.quoted_unit_price), "status": item.status} for item in db.scalars(select(OrderItem).where(OrderItem.order_id == order.id)).all()]} for order in orders]


@router.post("/orders/{order_id}/items/{item_id}/cancel")
def cancel_pending_item(order_id: int, item_id: int, current_user: CurrentCustomer, db: Session = Depends(get_db)):
    order = db.scalar(select(Order).where(Order.id == order_id, Order.customer_id == current_user.id).with_for_update())
    item = db.scalar(select(OrderItem).where(OrderItem.id == item_id, OrderItem.order_id == order_id).with_for_update()) if order else None
    if item is None: raise HTTPException(status_code=404, detail="Order item not found")
    if item.status != "PENDING": raise HTTPException(status_code=409, detail="Items cannot be cancelled after farmer acceptance or decision")
    item.status = "CANCELLED"
    active_item = db.scalar(select(OrderItem.id).where(OrderItem.order_id == order.id, OrderItem.status == "PENDING").limit(1))
    if active_item is None: order.status = "CANCELLED"
    db.commit()
    return {"id": item.id, "status": item.status}
