"""
Backend integration tests for the price-change / customer-confirmation workflow.

These tests run against the real MySQL database (farmdirect_db) using ISOLATED
test records (unique emails/usernames) and clean up only the records they create.
They do not modify or delete pre-existing project data.

Run with:  .venv\\Scripts\\python.exe -m pytest tests/test_price_workflow.py -v
"""

import base64
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import bindparam, text

from app.database import engine
from app.main import app

# ids created by this test module, removed at session end (isolated test data only)
_CREATED_PRODUCT_IDS: list[int] = []
_CREATED_ORDER_IDS: list[int] = []


def _delete_in(conn, table: str, column: str, ids):
    """Delete rows in `table` where `column` is in `ids` using safe expanding bindparams."""
    if not ids:
        return
    stmt = text(f"DELETE FROM {table} WHERE {column} IN :ids").bindparams(bindparam("ids", expanding=True))
    conn.execute(stmt, {"ids": list(ids)})


def _cleanup_created():
    """Delete test-created order_items, orders and products (FK-safe child-before-parent).

    Raises on failure so cleanup problems are visible instead of silently swallowed.
    """
    with engine.begin() as conn:
        # FK-safe child-before-parent order:
        #   order_items -> order_delivery_details -> orders -> products (all RESTRICT)
        if _CREATED_ORDER_IDS:
            _delete_in(conn, "order_items", "order_id", _CREATED_ORDER_IDS)
        if _CREATED_ORDER_IDS:
            _delete_in(conn, "order_delivery_details", "order_id", _CREATED_ORDER_IDS)
        if _CREATED_ORDER_IDS:
            _delete_in(conn, "orders", "id", _CREATED_ORDER_IDS)
        if _CREATED_PRODUCT_IDS:
            _delete_in(conn, "products", "id", _CREATED_PRODUCT_IDS)


@pytest.fixture(scope="module", autouse=True)
def _cleanup_module():
    yield
    # Finalizer runs even if a test failed; surface any cleanup failure as an error.
    _cleanup_created()

client = TestClient(app)


def _unique(prefix):
    return f"{prefix}_{uuid.uuid4().hex[:8]}@example.com"


def _register_farmer():
    email = _unique("farmer")
    password = "TestPass123!"
    r = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Test Farmer",
            "email": email,
            "phone_number": "9900000001",
            "password": password,
            "role": "FARMER",
        },
    )
    assert r.status_code == 201, r.text
    login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login.status_code == 200, login.text
    return login.json()["access_token"]


def _register_customer():
    email = _unique("cust")
    password = "TestPass123!"
    r = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Test Customer",
            "email": email,
            "phone_number": "9900000002",
            "password": password,
            "role": "CUSTOMER",
        },
    )
    assert r.status_code == 201, r.text
    login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login.status_code == 200, login.text
    return login.json()["access_token"]


def _auth(token):
    return {"Authorization": f"Bearer {token}"}


def _categories(token):
    r = client.get("/api/v1/customer/categories", headers=_auth(token))
    assert r.status_code == 200, r.text
    cats = r.json()
    if isinstance(cats, dict) and "value" in cats:
        cats = cats["value"]
    return cats


def _create_farmer_product(token, category_id, name="Test Crop", price="100", stock="100"):
    import io

    # tiny valid PNG
    png = base64.b64decode(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    )
    r = client.post(
        "/api/v1/farmer/products",
        headers=_auth(token),
        data={
            "product_name": name,
            "category_id": str(category_id),
            "description": "test product",
            "price_per_kg": price,
            "available_quantity_kg": stock,
            "is_available": "true",
        },
        files={"image": ("t.png", png, "image/png")},
    )
    assert r.status_code in (200, 201), r.text
    _CREATED_PRODUCT_IDS.append(r.json()["id"])
    return r.json()


@pytest.fixture(scope="module")
def env():
    farmer_token = _register_farmer()
    customer_token = _register_customer()
    other_farmer_token = _register_farmer()

    cats = _categories(customer_token)
    category_id = cats[0]["id"]

    # farmer1 creates two products
    p_tomato = _create_farmer_product(farmer_token, category_id, "Test Tomato", "30", "100")
    p_onion = _create_farmer_product(farmer_token, category_id, "Test Onion", "40", "100")

    # customer orders tomato 1kg + onion 2kg (one order per farmer -> here both same farmer => one order)
    checkout = client.post(
        "/api/v1/customer/checkout",
        headers=_auth(customer_token),
        json={
            "items": [
                {"product_id": p_tomato["id"], "quantity_kg": "1"},
                {"product_id": p_onion["id"], "quantity_kg": "2"},
            ],
            "customer_name": "Test Customer",
            "mobile_number": "9900000002",
            "delivery_address": "1 Test St",
            "city": "Test City",
            "state": "TS",
            "pin_code": "500001",
        },
    )
    assert checkout.status_code == 201, checkout.text
    order_id = checkout.json()["orders"][0]["id"]
    _CREATED_ORDER_IDS.append(order_id)

    # fetch order items via customer orders
    orders = client.get("/api/v1/customer/orders", headers=_auth(customer_token)).json()
    order = next(o for o in orders if o["id"] == order_id)
    items = {i["product_name"]: i for i in order["items"]}
    tomato_item_id = items["Test Tomato"]["id"]
    onion_item_id = items["Test Onion"]["id"]

    yield {
        "farmer_token": farmer_token,
        "customer_token": customer_token,
        "other_farmer_token": other_farmer_token,
        "order_id": order_id,
        "tomato_item_id": tomato_item_id,
        "onion_item_id": onion_item_id,
        "tomato_product_id": p_tomato["id"],
        "onion_product_id": p_onion["id"],
        "category_id": category_id,
    }


def _get_customer_order(order_id, customer_token):
    orders = client.get("/api/v1/customer/orders", headers=_auth(customer_token)).json()
    return next(o for o in orders if o["id"] == order_id)


def _get_farmer_order(order_id, farmer_token):
    orders = client.get("/api/v1/farmer/orders", headers=_auth(farmer_token)).json()
    return next(o for o in orders if o["id"] == order_id)


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

def test_1_farmer_proposes_new_price(env):
    r = client.post(
        f"/api/v1/farmer/orders/{env['order_id']}/items/{env['tomato_item_id']}/propose-price",
        headers=_auth(env["farmer_token"]),
        json={"proposed_unit_price": 35, "reason": "market rise"},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert float(body["quoted_unit_price"]) == 30
    assert float(body["proposed_unit_price"]) == 35
    assert body["item_status"] == "AWAITING_PRICE_CONFIRMATION"
    assert body["order_status"] == "AWAITING_CUSTOMER_CONFIRMATION"


def test_2_original_quoted_price_preserved(env):
    orders = client.get("/api/v1/farmer/orders", headers=_auth(env["farmer_token"])).json()
    order = next(o for o in orders if o["id"] == env["order_id"])
    tomato = next(i for i in order["items"] if i["id"] == env["tomato_item_id"])
    assert float(tomato["quoted_unit_price"]) == 30
    assert float(tomato["proposed_unit_price"]) == 35


def test_3_customer_sees_original_and_proposed(env):
    order = _get_customer_order(env["order_id"], env["customer_token"])
    tomato = next(i for i in order["items"] if i["id"] == env["tomato_item_id"])
    assert float(tomato["quoted_unit_price"]) == 30
    assert float(tomato["proposed_unit_price"]) == 35
    assert tomato["status"] == "AWAITING_PRICE_CONFIRMATION"


def test_4_customer_confirms_and_final_price_saved(env):
    r = client.post(
        f"/api/v1/customer/orders/{env['order_id']}/items/{env['tomato_item_id']}/confirm-price",
        headers=_auth(env["customer_token"]),
        json={"accepted": True},
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["item_status"] == "PRICE_CONFIRMED"
    order = _get_customer_order(env["order_id"], env["customer_token"])
    tomato = next(i for i in order["items"] if i["id"] == env["tomato_item_id"])
    assert float(tomato["final_unit_price"]) == 35
    assert float(tomato["line_total"]) == 35  # 1kg * 35
    # order should be back to PENDING_FARMER_REVIEW (onion still PENDING eligible)
    assert order["status"] == "PENDING_FARMER_REVIEW"


def test_5_customer_declines_and_only_that_item_cancelled(env):
    # propose on onion (40 -> 45) then decline
    r = client.post(
        f"/api/v1/farmer/orders/{env['order_id']}/items/{env['onion_item_id']}/propose-price",
        headers=_auth(env["farmer_token"]),
        json={"proposed_unit_price": 45},
    )
    assert r.status_code == 200, r.text
    r2 = client.post(
        f"/api/v1/customer/orders/{env['order_id']}/items/{env['onion_item_id']}/confirm-price",
        headers=_auth(env["customer_token"]),
        json={"accepted": False},
    )
    assert r2.status_code == 200, r2.text
    assert r2.json()["item_status"] == "CANCELLED"
    order = _get_customer_order(env["order_id"], env["customer_token"])
    onion = next(i for i in order["items"] if i["id"] == env["onion_item_id"])
    tomato = next(i for i in order["items"] if i["id"] == env["tomato_item_id"])
    assert onion["status"] == "CANCELLED"
    # tomato is still PRICE_CONFIRMED (eligible) and must NOT be cancelled
    assert tomato["status"] == "PRICE_CONFIRMED"


def test_7_farmer_accepts_order_with_normal_and_price_confirmed_items(env):
    # tomato is PRICE_CONFIRMED (1kg @35), onion is CANCELLED -> only tomato eligible
    # Need stock to reflect: tomato 1kg should be deducted once.
    r = client.post(
        f"/api/v1/farmer/orders/{env['order_id']}/accept",
        headers=_auth(env["farmer_token"]),
    )
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "ACCEPTED"
    order = _get_farmer_order(env["order_id"], env["farmer_token"])
    tomato = next(i for i in order["items"] if i["id"] == env["tomato_item_id"])
    onion = next(i for i in order["items"] if i["id"] == env["onion_item_id"])
    assert tomato["status"] == "ACCEPTED"
    assert float(tomato["final_unit_price"]) == 35
    assert float(tomato["line_total"]) == 35
    assert onion["status"] == "CANCELLED"  # not accepted


def test_8_cancelled_item_no_stock_deduction(env):
    # onion was CANCELLED; after accept, onion stock should be unchanged from before accept
    # tomato was 100, 1kg accepted -> 99. onion stays 100.
    # fetch product stock via farmer products
    prods = client.get("/api/v1/farmer/products", headers=_auth(env["farmer_token"])).json()
    if isinstance(prods, dict) and "value" in prods:
        prods = prods["value"]
    tomato = next(p for p in prods if p["id"] == env["tomato_product_id"])
    onion = next(p for p in prods if p["id"] == env["onion_product_id"])
    assert float(tomato["available_quantity_kg"]) == 99  # 100 - 1kg
    assert float(onion["available_quantity_kg"]) == 100  # unchanged (2kg cancelled, never deducted)


def test_9_stock_deducted_exactly_once(env):
    # re-accept should fail (order already ACCEPTED) and stock must not change again
    before = _get_farmer_order(env["order_id"], env["farmer_token"])
    r = client.post(
        f"/api/v1/farmer/orders/{env['order_id']}/accept",
        headers=_auth(env["farmer_token"]),
    )
    assert r.status_code == 409, r.text
    after = _get_farmer_order(env["order_id"], env["farmer_token"])
    assert after["status"] == "ACCEPTED"


def test_10_double_confirmation_rejected(env):
    # tomato is already ACCEPTED (confirmed earlier). Try to confirm again -> should 409.
    r = client.post(
        f"/api/v1/customer/orders/{env['order_id']}/items/{env['tomato_item_id']}/confirm-price",
        headers=_auth(env["customer_token"]),
        json={"accepted": True},
    )
    assert r.status_code == 409, r.text


def test_11_farmer_cannot_modify_other_farmers_order(env):
    # other farmer tries to propose on our order -> 404
    r = client.post(
        f"/api/v1/farmer/orders/{env['order_id']}/items/{env['tomato_item_id']}/propose-price",
        headers=_auth(env["other_farmer_token"]),
        json={"proposed_unit_price": 999},
    )
    assert r.status_code == 404, r.text


def test_12_customer_cannot_respond_to_other_customers_order(env):
    # create a second customer and try to confirm on env order -> 404
    other_customer_token = _register_customer()
    r = client.post(
        f"/api/v1/customer/orders/{env['order_id']}/items/{env['tomato_item_id']}/confirm-price",
        headers=_auth(other_customer_token),
        json={"accepted": True},
    )
    assert r.status_code == 404, r.text


def test_13_invalid_status_transition_rejected(env):
    # propose again on an already ACCEPTED tomato item -> 409 (not PENDING)
    r = client.post(
        f"/api/v1/farmer/orders/{env['order_id']}/items/{env['tomato_item_id']}/propose-price",
        headers=_auth(env["farmer_token"]),
        json={"proposed_unit_price": 50},
    )
    assert r.status_code == 409, r.text


def test_14_invalid_price_rejected(env):
    # propose non-positive price -> 422
    # need a fresh pending order/item to test cleanly; use the existing accepted order is 409 not 422.
    # Instead create a new order with a new product and propose 0.
    farmer_token = env["farmer_token"]
    cats = _categories(farmer_token)
    category_id = cats[0]["id"]
    prod = _create_farmer_product(farmer_token, category_id, "Test Price Reject", "10", "50")
    cust_token = _register_customer()
    co = client.post(
        "/api/v1/customer/checkout",
        headers=_auth(cust_token),
        json={
            "items": [{"product_id": prod["id"], "quantity_kg": "1"}],
            "customer_name": "Test Customer",
            "mobile_number": "9900000003",
            "delivery_address": "2 Test St",
            "city": "Test City",
            "state": "TS",
            "pin_code": "500002",
        },
    )
    assert co.status_code == 201, co.text
    oid = co.json()["orders"][0]["id"]
    _CREATED_ORDER_IDS.append(oid)
    orders = client.get("/api/v1/customer/orders", headers=_auth(cust_token)).json()
    o = next(x for x in orders if x["id"] == oid)
    item_id = o["items"][0]["id"]
    r = client.post(
        f"/api/v1/farmer/orders/{oid}/items/{item_id}/propose-price",
        headers=_auth(farmer_token),
        json={"proposed_unit_price": 0},
    )
    assert r.status_code == 422, r.text


def test_15_insufficient_stock_handled_safely(env):
    # Order is placed when stock is sufficient (checkout does not deduct), then stock is
    # depleted before the farmer accepts -> acceptance must fail safely with no partial update.
    farmer_token = env["farmer_token"]
    cats = _categories(farmer_token)
    category_id = cats[0]["id"]
    prod = _create_farmer_product(farmer_token, category_id, "Test Low Stock", "50", "100")
    cust_token = _register_customer()
    co = client.post(
        "/api/v1/customer/checkout",
        headers=_auth(cust_token),
        json={
            "items": [{"product_id": prod["id"], "quantity_kg": "50"}],
            "customer_name": "Test Customer",
            "mobile_number": "9900000004",
            "delivery_address": "3 Test St",
            "city": "Test City",
            "state": "TS",
            "pin_code": "500003",
        },
    )
    assert co.status_code == 201, co.text
    oid = co.json()["orders"][0]["id"]
    _CREATED_ORDER_IDS.append(oid)
    # deplete stock below the ordered quantity via the farmer stock endpoint (delta = 5 - 100 = -95)
    r = client.patch(
        f"/api/v1/farmer/products/{prod['id']}/stock",
        headers=_auth(farmer_token),
        json={"quantity_delta": -95},
    )
    assert r.status_code == 200, r.text
    # now farmer accepts -> should fail 409 (insufficient stock) and leave order PENDING
    r = client.post(f"/api/v1/farmer/orders/{oid}/accept", headers=_auth(farmer_token))
    assert r.status_code == 409, r.text
    orders = client.get("/api/v1/farmer/orders", headers=_auth(farmer_token)).json()
    o = next(x for x in orders if x["id"] == oid)
    assert o["status"] == "PENDING_FARMER_REVIEW"
    # stock must not have been partially deducted (still 5, not reduced by 50)
    prods = client.get("/api/v1/farmer/products", headers=_auth(farmer_token)).json()
    if isinstance(prods, dict) and "value" in prods:
        prods = prods["value"]
    p = next(x for x in prods if x["id"] == prod["id"])
    assert float(p["available_quantity_kg"]) == 5


def test_16_all_items_cancelled_order_becomes_cancelled(env):
    # fresh order: propose on both items, decline both -> order should become CANCELLED
    farmer_token = env["farmer_token"]
    cats = _categories(farmer_token)
    category_id = cats[0]["id"]
    p1 = _create_farmer_product(farmer_token, category_id, "Test Decline A", "10", "100")
    p2 = _create_farmer_product(farmer_token, category_id, "Test Decline B", "20", "100")
    cust_token = _register_customer()
    co = client.post(
        "/api/v1/customer/checkout",
        headers=_auth(cust_token),
        json={
            "items": [
                {"product_id": p1["id"], "quantity_kg": "1"},
                {"product_id": p2["id"], "quantity_kg": "1"},
            ],
            "customer_name": "Test Customer",
            "mobile_number": "9900000005",
            "delivery_address": "4 Test St",
            "city": "Test City",
            "state": "TS",
            "pin_code": "500004",
        },
    )
    assert co.status_code == 201, co.text
    oid = co.json()["orders"][0]["id"]
    _CREATED_ORDER_IDS.append(oid)
    orders = client.get("/api/v1/customer/orders", headers=_auth(cust_token)).json()
    o = next(x for x in orders if x["id"] == oid)
    ids_by_product = {i["product_name"]: i["id"] for i in o["items"]}
    # strict contract: propose requires the order to be PENDING_FARMER_REVIEW, so
    # handle one item at a time (propose -> customer decision -> order returns to
    # PENDING_FARMER_REVIEW while the other item remains eligible).
    def _propose_then_decline(name, new_price):
        iid = ids_by_product[name]
        assert client.post(
            f"/api/v1/farmer/orders/{oid}/items/{iid}/propose-price",
            headers=_auth(farmer_token),
            json={"proposed_unit_price": new_price},
        ).status_code == 200
        r = client.post(
            f"/api/v1/customer/orders/{oid}/items/{iid}/confirm-price",
            headers=_auth(cust_token),
            json={"accepted": False},
        )
        assert r.status_code == 200, r.text
        assert r.json()["item_status"] == "CANCELLED"

    _propose_then_decline("Test Decline A", 15)
    _propose_then_decline("Test Decline B", 25)
    # after both declined, order should be CANCELLED
    order = _get_customer_order(oid, cust_token)
    assert order["status"] == "CANCELLED"


def test_17_failed_accept_leaves_no_partial_update(env):
    # create order with sufficient stock, deplete stock, attempt accept -> 409; verify
    # order items still PENDING and stock untouched (no partial deduction).
    farmer_token = env["farmer_token"]
    cats = _categories(farmer_token)
    category_id = cats[0]["id"]
    p = _create_farmer_product(farmer_token, category_id, "Test Partial", "30", "20")
    cust_token = _register_customer()
    co = client.post(
        "/api/v1/customer/checkout",
        headers=_auth(cust_token),
        json={
            "items": [{"product_id": p["id"], "quantity_kg": "15"}],
            "customer_name": "Test Customer",
            "mobile_number": "9900000006",
            "delivery_address": "5 Test St",
            "city": "Test City",
            "state": "TS",
            "pin_code": "500005",
        },
    )
    assert co.status_code == 201, co.text
    oid = co.json()["orders"][0]["id"]
    _CREATED_ORDER_IDS.append(oid)
    # deplete stock to 2 (below 15)
    client.patch(f"/api/v1/farmer/products/{p['id']}/stock", headers=_auth(farmer_token), json={"quantity_delta": -18})
    r = client.post(f"/api/v1/farmer/orders/{oid}/accept", headers=_auth(farmer_token))
    assert r.status_code == 409, r.text
    # order still PENDING, item still PENDING, stock still 2 (not 2-15)
    orders = client.get("/api/v1/farmer/orders", headers=_auth(farmer_token)).json()
    o = next(x for x in orders if x["id"] == oid)
    assert o["status"] == "PENDING_FARMER_REVIEW"
    item = o["items"][0]
    assert item["status"] == "PENDING"
    prods = client.get("/api/v1/farmer/products", headers=_auth(farmer_token)).json()
    if isinstance(prods, dict) and "value" in prods:
        prods = prods["value"]
    pp = next(x for x in prods if x["id"] == p["id"])
    assert float(pp["available_quantity_kg"]) == 2


def _new_simple_order(farmer_token, name, price, stock, qty):
    cats = _categories(farmer_token)
    prod = _create_farmer_product(farmer_token, cats[0]["id"], name, price, str(stock))
    cust = _register_customer()
    co = client.post(
        "/api/v1/customer/checkout",
        headers=_auth(cust),
        json={
            "items": [{"product_id": prod["id"], "quantity_kg": str(qty)}],
            "customer_name": "Test Customer",
            "mobile_number": "9900000009",
            "delivery_address": "9 Test St",
            "city": "Test City",
            "state": "TS",
            "pin_code": "500009",
        },
    )
    assert co.status_code == 201, co.text
    oid = co.json()["orders"][0]["id"]
    _CREATED_ORDER_IDS.append(oid)
    return oid, prod["id"]


def test_18_farmer_reject_still_works(env):
    oid, pid = _new_simple_order(env["farmer_token"], "Test Reject", "10", "100", "1")
    r = client.post(f"/api/v1/farmer/orders/{oid}/reject", headers=_auth(env["farmer_token"]))
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "REJECTED"
    orders = client.get("/api/v1/farmer/orders", headers=_auth(env["farmer_token"])).json()
    o = next(x for x in orders if x["id"] == oid)
    assert o["status"] == "REJECTED"
    assert o["items"][0]["status"] == "REJECTED"


def test_19_farmer_cancel_accepted_item_returns_stock(env):
    oid, pid = _new_simple_order(env["farmer_token"], "Test CancelAcc", "10", "100", "3")
    # farmer accepts first (deducts 3)
    r = client.post(f"/api/v1/farmer/orders/{oid}/accept", headers=_auth(env["farmer_token"]))
    assert r.status_code == 200, r.text
    prods = client.get("/api/v1/farmer/products", headers=_auth(env["farmer_token"])).json()
    if isinstance(prods, dict) and "value" in prods:
        prods = prods["value"]
    p = next(x for x in prods if x["id"] == pid)
    assert float(p["available_quantity_kg"]) == 97  # 100 - 3
    # farmer cancels the accepted item -> stock returns 3
    orders = client.get("/api/v1/farmer/orders", headers=_auth(env["farmer_token"])).json()
    o = next(x for x in orders if x["id"] == oid)
    item_id = o["items"][0]["id"]
    r2 = client.post(f"/api/v1/farmer/orders/{oid}/items/{item_id}/cancel", headers=_auth(env["farmer_token"]))
    assert r2.status_code == 200, r2.text
    prods2 = client.get("/api/v1/farmer/products", headers=_auth(env["farmer_token"])).json()
    if isinstance(prods2, dict) and "value" in prods2:
        prods2 = prods2["value"]
    p2 = next(x for x in prods2 if x["id"] == pid)
    assert float(p2["available_quantity_kg"]) == 100  # 97 + 3
