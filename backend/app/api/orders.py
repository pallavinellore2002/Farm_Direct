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
from app.schemas.order_item import OrderItemPriceDecision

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
    return [{"id": order.id, "status": order.status, "farmer_profile_id": order.farmer_profile_id, "created_at": order.created_at, "items": [{"id": item.id, "product_name": item.product_name_snapshot, "quantity_kg": float(item.quantity_kg), "quoted_unit_price": float(item.quoted_unit_price), "proposed_unit_price": float(item.proposed_unit_price) if item.proposed_unit_price is not None else None, "final_unit_price": float(item.final_unit_price) if item.final_unit_price is not None else None, "line_total": float(item.line_total) if item.line_total is not None else None, "status": item.status} for item in db.scalars(select(OrderItem).where(OrderItem.order_id == order.id)).all()]} for order in orders]


@router.post("/orders/{order_id}/items/{item_id}/confirm-price")
def confirm_item_price(order_id: int, item_id: int, payload: OrderItemPriceDecision, current_user: CurrentCustomer, db: Session = Depends(get_db)):
    order = db.scalar(select(Order).where(Order.id == order_id, Order.customer_id == current_user.id).with_for_update())
    if order is None: raise HTTPException(status_code=404, detail="Order not found")
    item = db.scalar(select(OrderItem).where(OrderItem.id == item_id, OrderItem.order_id == order.id).with_for_update())
    if item is None: raise HTTPException(status_code=404, detail="Order item not found")
    if item.status != "AWAITING_PRICE_CONFIRMATION": raise HTTPException(status_code=409, detail="Item is not awaiting price confirmation")
    if payload.accepted:
        item.final_unit_price = item.proposed_unit_price
        item.line_total = item.quantity_kg * item.final_unit_price
        item.status = "PRICE_CONFIRMED"
    else:
        item.status = "CANCELLED"
    db.flush()
    order = _refresh_order_status(db, order)
    db.commit(); db.refresh(order); db.refresh(item)
    return {"id": item.id, "item_status": item.status, "order_status": order.status}


def _refresh_order_status(db: Session, order: Order) -> Order:
    """Derive the order-level status from the current item states.

    - If any item still awaits customer price confirmation, keep the order
      awaiting customer confirmation.
    - If only PENDING/PRICE_CONFIRMED items remain (none awaiting confirmation),
      return to PENDING_FARMER_REVIEW so the farmer can accept.
    - If nothing eligible remains, mark CANCELLED.
    """
    items = db.scalars(select(OrderItem).where(OrderItem.order_id == order.id)).all()
    if any(item.status == "AWAITING_PRICE_CONFIRMATION" for item in items):
        order.status = "AWAITING_CUSTOMER_CONFIRMATION"
        return order
    eligible = any(item.status in ("PENDING", "PRICE_CONFIRMED") for item in items)
    if eligible:
        order.status = "PENDING_FARMER_REVIEW"
    else:
        order.status = "CANCELLED"
    return order


@router.post("/orders/{order_id}/items/{item_id}/cancel")
def cancel_pending_item(order_id: int, item_id: int, current_user: CurrentCustomer, db: Session = Depends(get_db)):
    order = db.scalar(select(Order).where(Order.id == order_id, Order.customer_id == current_user.id).with_for_update())
    item = db.scalar(select(OrderItem).where(OrderItem.id == item_id, OrderItem.order_id == order_id).with_for_update()) if order else None
    if item is None: raise HTTPException(status_code=404, detail="Order item not found")
    if item.status != "PENDING": raise HTTPException(status_code=409, detail="Items cannot be cancelled after farmer acceptance or decision")
    item.status = "CANCELLED"
    order = _refresh_order_status(db, order)
    db.commit(); db.refresh(order)
    return {"id": item.id, "status": item.status, "order_status": order.status}
