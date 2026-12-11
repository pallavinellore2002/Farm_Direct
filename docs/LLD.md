# FarmDirect -- Low-Level Design (LLD)

## 1. Purpose

This document describes how individual FarmDirect features should be
implemented. It defines the proposed backend modules, database
structures, API contracts, validation rules, authorization checks,
business logic, and test cases.

LLD is the implementation reference. If a design choice is still
undecided, it is marked as an open decision rather than silently treated
as finalized.

## 2. Implementation Baseline

-   Frontend: React, JavaScript, HTML, CSS, Vite.
-   Backend: Python, FastAPI.
-   Validation: Pydantic.
-   ORM: SQLAlchemy.
-   Database: MySQL 8.x using InnoDB.
-   Authentication: JWT access tokens and Argon2/bcrypt password
    hashing.
-   Testing: pytest and HTTPX.
-   API prefix: `/api/v1`.
-   Currency: INR.
-   Timestamps: store consistently in UTC; convert for display.

## 3. Proposed Project Structure

``` text
FarmDirect/
├── docs/
│   ├── SYSTEM_DESIGN.md
│   ├── HLD.md
│   └── LLD.md
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── context/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── routers/
│   │   │       └── router.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   └── security.py
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── utils/
│   │   ├── main.py
│   │   ├── database.py
│   │   └── __init__.py
│   ├── tests/
│   ├── .env
│   ├── .env.example
│   └── requirements.txt
├── .gitignore
└── README.md
```

This is the target structure. Some folders and files will be created
when their implementation stage begins. Do not create empty files just
to match the tree before they are needed.

## 4. Backend Layer Responsibilities

### 4.1 API routers

Responsibilities:

-   Declare HTTP method and path.
-   Read path, query, and body parameters.
-   Declare dependencies such as current user and database session.
-   Call the appropriate service.
-   Return a response schema and suitable status code.

Routers should remain thin. They should not contain long SQL queries or
complex business workflows.

### 4.2 Schemas

Pydantic schemas define external API input and output.

Examples:

-   `UserRegister`
-   `UserLogin`
-   `UserResponse`
-   `FarmerProfileCreate`
-   `FarmerProfileUpdate`
-   `FarmerProfileResponse`
-   `ProductCreate`
-   `ProductUpdate`
-   `ProductResponse`
-   `OrderCreate` / `OrderItemCreate`
-   `OrderResponse` / `OrderItemResponse`
-   `PriceChangeProposal` / `PriceChangeDecision`
-   `OrderStatusUpdate`

Never expose password hashes or internal-only fields in response
schemas.

### 4.3 Services

Services contain business rules.

Examples:

-   `AuthService`: registration and credential verification.
-   `ProductService`: product ownership and availability rules.
-   `OrderService`: grouped order creation, price-change proposals and customer decisions, whole-order acceptance/rejection, item-level cancellation, completion, and transactional stock handling.

### 4.4 Repositories

Repositories contain database access operations, such as retrieving a
user by normalized email or listing available products with filters.

### 4.5 Models

SQLAlchemy models map Python classes to MySQL tables and define
relationships, indexes, and constraints.

### 4.6 Core

-   `config.py`: read and validate environment configuration.
-   `security.py`: password hashing, password verification, token
    creation, and token verification.
-   Shared dependencies: database session and authenticated-user
    resolution.

## 5. Database Design

### 5.1 Important schema decisions

The following is a proposed baseline, not a migration that should be run
without review.

-   Use InnoDB for transactional behavior.
-   Use integer primary keys initially.
-   Use `DECIMAL` for money and measured quantities where decimal
    precision matters.
-   Use foreign keys for ownership and relationships.
-   Add `created_at` and `updated_at` where useful.
-   Normalize email consistently before checking uniqueness.
-   Store password hashes only.
-   Avoid hard deletion of records referenced by order history.
-   One order contains one or more order items, all belonging to the same farmer. Different farmers receive separate orders.
-   Each order item has an independent status so one item can be cancelled without cancelling other items.
-   Keep the quoted price, farmer-proposed price (if any), and customer-confirmed final price distinct.

### 5.2 `users` table

Purpose: authentication identity and role.

  Column            Suggested type   Constraints / meaning
  ----------------- ---------------- -----------------------------------
  `id`              BIGINT           Primary key, auto increment
  `name`            VARCHAR(120)     Required
  `email`           VARCHAR(255)     Required, unique normalized value
  `password_hash`   VARCHAR(255)     Required; never return to client
  `role`            VARCHAR(20)      Required; `CUSTOMER` or `FARMER`
  `is_active`       BOOLEAN          Required, default true
  `created_at`      DATETIME         Required
  `updated_at`      DATETIME         Required

Indexes: unique index on normalized email. Consider a role index only if
queries justify it.

### 5.3 `farmer_profiles` table

Purpose: farmer-specific information, separated from login credentials.

  -----------------------------------------------------------------------
  Column                  Suggested type          Constraints / meaning
  ----------------------- ----------------------- -----------------------
  `id`                    BIGINT                  Primary key

  `user_id`               BIGINT                  Required, unique FK to
                                                  `users.id`

  `farm_name`             VARCHAR(160)            Required

  `description`           TEXT                    Optional

  `location`              VARCHAR(255)            Required or optional
                                                  per product decision

  `phone`                 VARCHAR(30)             Optional; validate
                                                  format

  `created_at`            DATETIME                Required

  `updated_at`            DATETIME                Required
  -----------------------------------------------------------------------

A farmer profile belongs to one user. A user with the customer role must
not create or modify a farmer profile.

### 5.4 `categories` table

Purpose: consistent product classification.

  Column          Suggested type   Constraints / meaning
  --------------- ---------------- -----------------------
  `id`            BIGINT           Primary key
  `name`          VARCHAR(100)     Required, unique
  `description`   VARCHAR(255)     Optional
  `is_active`     BOOLEAN          Default true
  `created_at`    DATETIME         Required

Seed examples: Vegetables, Fruits, Grains, Pulses, and Herbs. These are
initial sample categories, not a fixed exhaustive list.

### 5.5 `products` table

Purpose: farmer-owned product listings.

  -----------------------------------------------------------------------
  Column                  Suggested type          Constraints / meaning
  ----------------------- ----------------------- -----------------------
  `id`                    BIGINT                  Primary key

  `farmer_id`             BIGINT                  Required FK to
                                                  `users.id`

  `category_id`           BIGINT                  Required FK to
                                                  `categories.id`

  `name`                  VARCHAR(160)            Required

  `description`           TEXT                    Optional

  `price`                 DECIMAL(10,2)           Required; INR per
                                                  selected unit

  `unit`                  VARCHAR(20)             Required, e.g. `kg`,
                                                  `piece`, `litre`

  `available_quantity`    DECIMAL(10,3)           Required, default zero;
                                                  cannot be negative

  `image_url`             VARCHAR(2048)           Optional

  `is_available`          BOOLEAN                 Required

  `is_active`             BOOLEAN                 Required; supports
                                                  deactivation

  `created_at`            DATETIME                Required

  `updated_at`            DATETIME                Required
  -----------------------------------------------------------------------

The `farmer_id` references the user who owns the listing and must have
the farmer role. The service layer enforces that rule. Add indexes for
farmer, category, and listing availability based on actual query
patterns.

### 5.6 `orders` table

Purpose: a customer's order request to one farmer.

  Column            Suggested type   Constraints / meaning
  ----------------- ---------------- ------------------------------------
  `id`              BIGINT           Primary key
  `customer_id`     BIGINT           Required FK to `users.id`
  `farmer_id`       BIGINT           Required FK to `users.id`
  `status`          VARCHAR(30)      Required; controlled status values
  `total_amount`    DECIMAL(12,2)    Required; calculated by backend
  `customer_note`   VARCHAR(500)     Optional
  `created_at`      DATETIME         Required
  `updated_at`      DATETIME         Required

### 5.7 `order_items` table

Purpose: store each product line within an order, including requested quantity, unit, item status, and the quoted/proposed/final agreed price values.

  Column                    Suggested type   Constraints / meaning
  ------------------------- ---------------- ------------------------------------------
  `id`                      BIGINT           Primary key
  `order_id`                BIGINT           Required FK to `orders.id`
  `product_id`              BIGINT           Required FK to `products.id`
  `product_name_snapshot`   VARCHAR(160)     Product name when requested
  `quantity`                DECIMAL(10,3)    Required, greater than zero
  `unit`                    VARCHAR(20)      Unit captured at request time
  `quoted_unit_price`       DECIMAL(10,2)    Listing price quoted when customer submitted
  `proposed_unit_price`     DECIMAL(10,2)    Nullable; revised price proposed by farmer
  `final_unit_price`        DECIMAL(10,2)    Nullable until price is resolved/confirmed
  `line_total`              DECIMAL(12,2)    Backend-calculated using final agreed price
  `status`                  VARCHAR(40)      Independent item status

Every order must contain at least one item. All items in one order must belong to the farmer identified by `orders.farmer_id`; the service layer validates this rule. Products from different farmers are split into separate orders. The exact physical schema and constraints will be documented later in DATABASE.md and ER_DIAGRAM.md.

### 5.8 Relationship summary

-   `users` 1 --- 0..1 `farmer_profiles`.
-   `users` 1 --- many `products` as farmer.
-   `categories` 1 --- many `products`.
-   `users` 1 --- many `orders` as customer.
-   `users` 1 --- many `orders` as farmer.
-   `orders` 1 --- one or many `order_items`; every item in one order must belong to that order's farmer.
-   `products` 1 --- many historical `order_items`.

### 5.9 Delete and history rules

-   Do not cascade-delete users, products, or orders in a way that
    destroys order history.
-   Prefer deactivating a product (`is_active = false`) rather than
    deleting it after it has been ordered.
-   Restrict deletion when historical records depend on a row, unless a
    carefully designed archival strategy exists.
-   Preserve product name and unit snapshots, the quoted price, any proposed price, and the final customer-confirmed price in order-item history. The current `products.price` remains the farmer's editable listing price and does not rewrite existing order prices.

## 6. API Conventions

### 6.1 Base URL

Local development example:

`http://127.0.0.1:8000/api/v1`

Production must use HTTPS and its configured domain.

### 6.2 Request and response conventions

-   JSON request and response bodies.
-   UTF-8 encoding.
-   Use plural resource names.
-   Use appropriate HTTP verbs.
-   Use ISO 8601 timestamps.
-   Return stable IDs.
-   Do not return password hashes, internal token secrets, or ORM-only
    fields.
-   Paginate collection endpoints.

### 6.3 Common status codes

  Status   Use
  -------- --------------------------------------------
  200      Successful read or update
  201      Resource created
  204      Successful operation with no response body
  400      Invalid business request
  401      Missing or invalid authentication
  403      Authenticated but not permitted
  404      Resource not found or intentionally hidden
  409      Duplicate or conflicting operation
  422      Request schema validation failure
  500      Unexpected server error

## 7. Authentication API Design

### 7.1 Register

`POST /api/v1/auth/register`

Example request:

``` json
{
  "name": "Ravi Kumar",
  "email": "ravi@example.com",
  "password": "A-strong-example-password",
  "role": "FARMER"
}
```

Rules:

-   Trim name and email.
-   Normalize email consistently.
-   Validate password length and policy.
-   Validate role against allowed values.
-   Reject duplicate email with `409 Conflict`.
-   Hash password before persistence.
-   Create a farmer profile separately or require profile completion in
    a subsequent step.
-   Never accept a privileged administrator role from public
    registration.

Success: `201 Created` with safe user details only.

### 7.2 Login

`POST /api/v1/auth/login`

Example request:

``` json
{
  "email": "ravi@example.com",
  "password": "A-strong-example-password"
}
```

Rules:

-   Find user by normalized email.
-   Verify submitted password against password hash.
-   Return a generic invalid-credentials message.
-   Reject inactive accounts.
-   Issue a signed, expiring access token.

Success: `200 OK` with token metadata and safe user details, according
to the selected token-storage design.

### 7.3 Current user

`GET /api/v1/auth/me`

Authentication: required.

Returns the current user's safe profile and role.

## 8. Farmer Profile API Design

  -------------------------------------------------------------------------------------
  Method            Endpoint                        Access            Purpose
  ----------------- ------------------------------- ----------------- -----------------
  GET               `/api/v1/farmers/me`            Farmer            Get own farmer
                                                                      profile

  PUT               `/api/v1/farmers/me`            Farmer            Update own
                                                                      profile

  GET               `/api/v1/farmers/{farmer_id}`   Public, limited   View public
                                                    fields            farmer profile
  -------------------------------------------------------------------------------------

A profile response must not include private account fields. The public
endpoint must return only deliberately public information.

## 9. Category API Design

  Method   Endpoint               Access   Purpose
  -------- ---------------------- -------- ------------------------
  GET      `/api/v1/categories`   Public   List active categories

Category creation and editing are administrative operations and are
outside the first release unless an administrator module is added.

## 10. Product API Design

  ---------------------------------------------------------------------------------------
  Method            Endpoint                          Access            Purpose
  ----------------- --------------------------------- ----------------- -----------------
  POST              `/api/v1/products`                Farmer            Create own
                                                                        product

  GET               `/api/v1/products`                Public            Browse available
                                                                        products

  GET               `/api/v1/products/{product_id}`   Public            Get product
                                                                        details

  GET               `/api/v1/farmers/me/products`     Farmer            List own products

  PUT               `/api/v1/products/{product_id}`   Owning farmer     Update own
                                                                        product

  DELETE            `/api/v1/products/{product_id}`   Owning farmer     Deactivate or
                                                                        delete if safe
  ---------------------------------------------------------------------------------------

### 10.1 Create product request

`POST /api/v1/products`

Authentication: farmer required.

``` json
{
  "name": "Tomatoes",
  "description": "Fresh locally grown tomatoes",
  "category_id": 1,
  "price": "30.00",
  "unit": "kg",
  "available_quantity": "50.000",
  "image_url": null
}
```

Rules:

-   Farmer ID is derived from the authenticated user, not trusted from
    the request body.
-   Name is required and trimmed.
-   Category must exist and be active.
-   Price must be greater than zero.
-   Quantity must be zero or greater.
-   Unit must be one of the supported values.
-   URL must be validated if supplied.
-   Initial availability is derived from quantity and listing state.

Success: `201 Created`.

### 10.2 Product listing query parameters

`GET /api/v1/products`

Suggested query parameters:

-   `search`: product-name search.
-   `category_id`: filter by category.
-   `farmer_id`: filter by farmer.
-   `location`: optional location filter when location strategy is
    implemented.
-   `page`: page number, default 1.
-   `page_size`: default 12; enforce a maximum such as 100.
-   `sort`: allowlisted values such as `newest` or `price_asc`.

Return a paginated object containing `items`, `page`, `page_size`, and
`total`.

Only active and available listings should appear in the default public
listing.

### 10.3 Update product

`PUT /api/v1/products/{product_id}`

Authentication: farmer required.

Rules:

-   Load product and verify ownership.
-   Validate changed fields.
-   Prevent changes to owner ID through the payload.
-   Preserve order snapshots.
-   Return `404` for missing or intentionally hidden non-owned
    resources, according to the security policy.

### 10.4 Deactivate product

`DELETE /api/v1/products/{product_id}`

For products with order history, set `is_active = false` rather than
physically deleting the row. The response may be `204 No Content`.

## 11. Order API Design

Initial endpoints:

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/v1/orders` | Customer | Create one or more farmer-specific orders from the customer's cart |
| GET | `/api/v1/orders/me` | Customer | List own orders, including item details and statuses |
| GET | `/api/v1/orders/{order_id}` | Customer owner or assigned farmer | View authorized order and items |
| GET | `/api/v1/farmer/orders` | Farmer | List orders received by the farmer |
| PATCH | `/api/v1/farmer/orders/{order_id}/items/{item_id}/price` | Assigned farmer | Propose a revised price for one item |
| PATCH | `/api/v1/orders/{order_id}/items/{item_id}/price-decision` | Customer owner | Confirm or decline a proposed item price |
| PATCH | `/api/v1/farmer/orders/{order_id}/accept` | Assigned farmer | Accept the whole eligible order |
| PATCH | `/api/v1/farmer/orders/{order_id}/reject` | Assigned farmer | Reject the whole order |
| PATCH | `/api/v1/orders/{order_id}/items/{item_id}/cancel` | Customer owner | Cancel one item without automatically cancelling other items |
| PATCH | `/api/v1/orders/{order_id}/cancel` | Customer owner | Cancel the whole order when permitted |
| PATCH | `/api/v1/farmer/orders/{order_id}/complete` | Assigned farmer | Complete the order after fulfilment |

### 11.1 Create order request

`POST /api/v1/orders`

Authentication: customer required.

The request contains a cart of product lines. The backend groups lines by `farmer_id` and creates one order per farmer. The client must not supply trusted farmer IDs or prices.

Example request:

```json
{
  "items": [
    {"product_id": 12, "quantity": "2.000"},
    {"product_id": 18, "quantity": "1.000"},
    {"product_id": 25, "quantity": "3.000"}
  ],
  "customer_note": "Please contact me before pickup."
}
```

If products 12 and 18 belong to Farmer A and product 25 belongs to Farmer B, the backend creates two orders: one for Farmer A containing two order items, and one for Farmer B containing one order item.

Rules:

- Customer ID is derived from authentication.
- Every product must exist, be active, and be available.
- Quantities must be greater than zero and use the product's supported unit.
- The backend reads each product's farmer, current price, name, and unit from the database.
- The backend stores the price displayed/quoted at submission in `quoted_unit_price`; it does not trust a price sent by React.
- The backend calculates line totals and order totals using decimal arithmetic.
- Each created order starts in `PENDING_FARMER_REVIEW`; each item starts in `PENDING`.
- Pending requests do not reserve stock. Stock is rechecked when the farmer accepts.
- The operation should be atomic per farmer order. If a request creates multiple farmer orders, document whether all groups are committed together or independently; initial implementation should prefer one transaction for the complete cart request.

Success: `201 Created` with the created order groups and their item details.

### 11.2 Propose a revised item price

`PATCH /api/v1/farmer/orders/{order_id}/items/{item_id}/price`

Authentication: assigned farmer required.

- Verify the order belongs to the authenticated farmer and the item belongs to the order.
- The order must still be awaiting farmer review; the item must not be cancelled or terminal.
- Compare the current product listing price with the item's quoted price.
- Store the farmer's proposed amount in `proposed_unit_price` without overwriting the quoted price.
- Set the item status to `AWAITING_PRICE_CONFIRMATION` and the order status to `AWAITING_CUSTOMER_CONFIRMATION`.
- Notify/display the proposal to the customer through the order details page. Push/email notifications are not required in the first release.

### 11.3 Customer confirms or declines a proposed price

`PATCH /api/v1/orders/{order_id}/items/{item_id}/price-decision`

Example request:

```json
{"decision": "CONFIRM"}
```

or

```json
{"decision": "DECLINE"}
```

Authentication: customer who owns the order required.

- The item must be in `AWAITING_PRICE_CONFIRMATION`.
- On `CONFIRM`, copy `proposed_unit_price` to `final_unit_price` and set item status to `PRICE_CONFIRMED`.
- On `DECLINE`, set only that item to `CANCELLED`; do not cancel other items in the order.
- Recalculate the order's payable/expected total from non-cancelled items using confirmed prices.
- If no active items remain, set the order to `CANCELLED`.
- The farmer may accept the whole order only after every remaining item has a resolved price.

### 11.4 Accept order

`PATCH /api/v1/farmer/orders/{order_id}/accept`

Authentication: assigned farmer required.

Transaction steps:

1. Begin transaction.
2. Load and lock the order; verify farmer ownership and an eligible order state.
3. Verify at least one non-cancelled item remains.
4. Verify every remaining item has a final agreed price: use the quoted price if no proposal was made, or the customer-confirmed proposed price if a proposal was made.
5. Lock all referenced product rows in a consistent order to reduce deadlock risk.
6. Verify every product is active and has sufficient stock for its order-item quantity.
7. Deduct stock for all remaining items.
8. Mark all remaining eligible items `ACCEPTED` and the order `ACCEPTED`. Previously cancelled items remain `CANCELLED`; the UI can show a partial-cancellation summary from the item statuses.
9. Commit. Roll back every stock and status change if any item fails validation.

Return `409 Conflict` for insufficient stock, unresolved price proposals, or invalid state transitions. Ensure repeated acceptance cannot deduct stock twice.

### 11.5 Reject order

`PATCH /api/v1/farmer/orders/{order_id}/reject`

- Assigned farmer only.
- Order must be awaiting farmer review and not already accepted or terminal.
- Reject the whole order; mark all non-cancelled items `REJECTED`.
- No stock is deducted under the acceptance-time stock policy.

### 11.6 Cancel an individual item or whole order

`PATCH /api/v1/orders/{order_id}/items/{item_id}/cancel`

- Customer who owns the order only.
- Cancel only the selected item; leave other items unchanged.
- Recalculate the order total from remaining items.
- If all items are cancelled, set the order to `CANCELLED`; if some remain, reflect the partial cancellation in the order summary.
- Cancellation after acceptance requires a defined stock-restoration rule and is an open policy decision before database implementation. Until that policy is finalized, allow item cancellation only before farmer acceptance.

`PATCH /api/v1/orders/{order_id}/cancel` cancels the entire order only when its state permits it. It must update all eligible non-terminal items consistently.

### 11.7 Complete order

`PATCH /api/v1/farmer/orders/{order_id}/complete`

- Assigned farmer only.
- Order must be accepted.
- Mark all accepted, non-cancelled items `COMPLETED` and the order `COMPLETED`. The item records preserve which lines were previously cancelled.

## 12. Order and Item State Models

Order-level state describes the whole customer-to-farmer request:

```mermaid
stateDiagram-v2
    [*] --> PENDING_FARMER_REVIEW
    PENDING_FARMER_REVIEW --> AWAITING_CUSTOMER_CONFIRMATION: Farmer proposes revised price
    AWAITING_CUSTOMER_CONFIRMATION --> PENDING_FARMER_REVIEW: Customer resolves all proposals
    PENDING_FARMER_REVIEW --> ACCEPTED: Farmer accepts; stock transaction succeeds
    PENDING_FARMER_REVIEW --> REJECTED: Farmer rejects
    PENDING_FARMER_REVIEW --> CANCELLED: Customer cancels all items
    ACCEPTED --> COMPLETED: Farmer fulfils order
```

Each order item has its own state so one product can be cancelled independently:

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> AWAITING_PRICE_CONFIRMATION: Farmer proposes changed price
    AWAITING_PRICE_CONFIRMATION --> PRICE_CONFIRMED: Customer confirms
    AWAITING_PRICE_CONFIRMATION --> CANCELLED: Customer declines
    PENDING --> ACCEPTED: Farmer accepts order
    PRICE_CONFIRMED --> ACCEPTED: Farmer accepts order
    PENDING --> CANCELLED: Customer cancels item
    PRICE_CONFIRMED --> CANCELLED: Customer cancels item
    ACCEPTED --> COMPLETED: Farmer fulfils item
```

The service layer must enforce these transitions. The overall order status describes the shared customer-to-farmer request. Partial cancellation is represented by the item statuses and can be displayed as a derived summary label; it does not require an additional stored order status. The overall order status must never imply that a cancelled item is active.

## 13. Validation Rules

### User

-   Name: required, trimmed, maximum length.
-   Email: valid format, normalized, unique.
-   Password: minimum length and secure password policy.
-   Role: allowlisted values only.
-   Never accept `password_hash` from a client.

### Farmer profile

-   Farm name: required.
-   Location: validate length and requiredness based on product
    decision.
-   Phone: optional unless selected as mandatory; normalize and
    validate.

### Product

-   Name: required, non-empty after trimming.
-   Category: must exist and be active.
-   Price: decimal and greater than zero.
-   Quantity: decimal and non-negative.
-   Unit: allowlisted supported unit.
-   Image URL: valid URL when present.
-   Owner: derived from authenticated farmer.

### Order

-   Customer role required.
-   Product must be active and available.
-   Quantity must be positive.
-   Product prices are read from the database; client-supplied prices are ignored.
-   Save the quoted price for each item at order submission.
-   A revised price must be proposed by the assigned farmer and confirmed by the customer before acceptance.
-   Store quoted, proposed, and final agreed prices separately; never silently overwrite the quote.
-   Each order item has an independent status and can be cancelled without cancelling sibling items.
-   All items in an order must belong to the order's farmer.
-   Order and item statuses must follow their respective state machines.
-   Stock updates for all items in an accepted order must be atomic.

## 14. Authentication and Authorization Details

### 14.1 Password handling

-   Hash during registration.
-   Verify during login.
-   Never decrypt passwords; password hashes are one-way.
-   Never log submitted passwords or hashes.

### 14.2 JWT claims

A minimal access token may contain:

-   `sub`: user ID.
-   `role`: user role, if role claims are used.
-   `iat`: issued-at time.
-   `exp`: expiry time.
-   `jti`: optional unique token identifier.

Validate signature, allowed algorithm, expiry, and required claims. Do
not accept an algorithm selected by an untrusted token header.

### 14.3 Permission matrix

  Operation                          Visitor   Customer   Farmer
  -------------------------------- --------- ---------- --------
  Browse public products                 Yes        Yes      Yes
  View public farmer profile             Yes        Yes      Yes
  Create order                            No        Yes       No
  View own customer orders                No        Yes       No
  Create product                          No         No      Yes
  Edit own product                        No         No      Yes
  Edit another farmer's product           No         No       No
  View orders assigned to farmer          No         No      Yes
  Accept/reject assigned order            No         No      Yes

Every permission is enforced on the backend. Hiding a button in React is
not authorization.

## 15. Frontend Design Details

### 15.1 Suggested React structure

``` text
src/
├── assets/
├── components/
│   ├── common/
│   ├── products/
│   ├── orders/
│   └── forms/
├── layouts/
├── pages/
│   ├── public/
│   ├── auth/
│   ├── customer/
│   └── farmer/
├── services/
│   ├── api.js
│   ├── authService.js
│   ├── productService.js
│   └── orderService.js
├── context/
│   └── AuthContext.jsx
├── hooks/
├── utils/
├── App.jsx
└── main.jsx
```

### 15.2 Suggested routes

  Route                    Page                 Access
  ------------------------ -------------------- ----------
  `/`                      Home                 Public
  `/products`              Product listing      Public
  `/products/:id`          Product details      Public
  `/register`              Registration         Public
  `/login`                 Login                Public
  `/customer/dashboard`    Customer dashboard   Customer
  `/customer/orders`       Customer orders      Customer
  `/farmer/dashboard`      Farmer dashboard     Farmer
  `/farmer/products`       Manage products      Farmer
  `/farmer/products/new`   Add product          Farmer
  `/farmer/orders`         Incoming orders      Farmer
  `/farmer/profile`        Farmer profile       Farmer

Frontend route guards improve navigation and user experience, but
FastAPI remains responsible for actual authorization.

### 15.3 Frontend API service

Create one shared API client responsible for:

-   Base URL configuration.
-   JSON serialization and parsing.
-   Adding the chosen authentication credential.
-   Handling non-success HTTP responses consistently.
-   Avoiding duplicated fetch logic in components.

Do not place secrets in Vite environment variables. Variables exposed to
browser code are public.

## 16. Error Response Design

Use a consistent error structure, for example:

``` json
{
  "detail": "The requested quantity is not available.",
  "code": "INSUFFICIENT_STOCK"
}
```

For validation errors, preserve field-level details in a safe,
predictable format. FastAPI's default validation response can be
retained initially or normalized through a common exception handler.

Never return raw exception text or database details to the client.

## 17. Transaction and Concurrency Design

The order acceptance operation is concurrency-sensitive.

-   Use a transaction.
-   Lock the product row with an appropriate MySQL locking read (for
    example, `SELECT ... FOR UPDATE`) within the transaction.
-   Check current stock after acquiring the lock.
-   Update stock and order status in the same transaction.
-   Commit only when all checks and writes succeed.
-   Roll back on exceptions.
-   Consider idempotency or state checks so repeated requests do not
    apply stock changes twice.
-   Test two customers/orders attempting to consume the last available
    stock concurrently.

The exact SQLAlchemy transaction/session pattern will be documented
alongside the implementation and tested against MySQL InnoDB.

## 18. Configuration and Environment Variables

`.env` is local and must be ignored by Git. `.env.example` contains
placeholders only.

Suggested variables:

``` dotenv
APP_NAME=FarmDirect
APP_ENV=development
API_V1_PREFIX=/api/v1
SECRET_KEY=replace_with_a_long_random_secret
ACCESS_TOKEN_EXPIRE_MINUTES=30

DB_HOST=localhost
DB_PORT=3306
DB_NAME=farmdirect_db
DB_USER=farmdirect_user
DB_PASSWORD=replace_with_local_password

FRONTEND_ORIGIN=http://localhost:5173
```

Do not commit real secrets. Do not use a production secret in local
examples. Validate required settings at application startup.

## 19. Testing Plan

### Authentication tests

-   Successful registration.
-   Duplicate email rejected.
-   Invalid email rejected.
-   Password is hashed.
-   Login succeeds with correct password.
-   Login fails with incorrect password.
-   Expired or malformed token rejected.
-   Customer cannot access farmer-only endpoint.

### Product tests

-   Farmer creates valid product.
-   Customer cannot create product.
-   Farmer cannot modify another farmer's product.
-   Invalid category rejected.
-   Negative price or quantity rejected.
-   Public listing excludes inactive/unavailable products by default.
-   Pagination and filters work.

### Order tests

-   Customer creates an order containing multiple products from one farmer.
-   Cart products from different farmers are split into separate orders.
-   Customer cannot create an order containing products owned by mixed farmers within one order.
-   Visitor cannot create order.
-   Farmer cannot create customer order.
-   Customer cannot view another customer's order.
-   Unassigned farmer cannot accept order.
-   Invalid order or item state transition rejected.
-   Farmer can propose a revised item price but cannot directly change the customer's quoted price.
-   Customer can confirm a proposed price; final agreed price is updated only after confirmation.
-   Customer can decline a proposed price and only that item is cancelled.
-   Customer can cancel one item without cancelling sibling items.
-   Farmer cannot accept while any remaining item has an unresolved price proposal.
-   Insufficient stock for any item prevents whole-order acceptance.
-   Successful whole-order acceptance updates stock for all remaining items once.
-   Concurrent acceptance cannot oversell.
-   Transaction failure rolls back both order and stock changes.

### Frontend tests/manual checks

-   Required-field validation.
-   Login and registration error display.
-   Loading and empty states.
-   Public product browsing.
-   Protected dashboard navigation.
-   Role-specific navigation.
-   Order status refresh and display.
-   Mobile responsive layout.

## 20. Logging and Observability

-   Log application startup and shutdown.
-   Log unexpected errors with request context.
-   Avoid logging passwords, JWTs, database credentials, or sensitive
    personal data.
-   Use structured logs where practical.
-   Add a health endpoint such as `GET /health` that confirms the API
    process is running. A separate readiness check may verify database
    connectivity without exposing internal details.

## 21. Implementation Sequence

1.  Create repository and documentation structure.
2.  Finalize open data and order-policy decisions.
3.  Create MySQL database and schema.
4.  Configure FastAPI settings and database sessions.
5.  Implement SQLAlchemy models and migrations/schema creation strategy.
6.  Implement registration, login, and current-user dependency.
7.  Implement farmer profile APIs.
8.  Implement categories and product APIs.
9.  Implement product browsing and filtering.
10. Implement grouped order creation and order queries.
11. Implement item-level price proposals, customer price decisions, item cancellation, and whole-order acceptance/rejection/completion with transactional stock handling.
12. Build React shared layout and routing.
13. Build authentication pages and role-aware navigation.
14. Build product listing and details pages.
15. Build farmer product management pages.
16. Build customer and farmer order pages.
17. Integrate frontend with backend.
18. Run unit, integration, authorization, and concurrency tests.
19. Prepare README, environment examples, and GitHub repository.
20. Deploy only after local behavior and security checks pass.

## 22. Open Decisions to Finalize Before Database Implementation

-   Is the product unit fixed to kg, or should the first release support kg, gram, litre, piece, dozen, and/or bag?
-   Is customer phone number required?
-   Is farmer location free text initially, or structured city/district/pincode?
-   Are product images included in the first release?
-   Can a customer cancel an item after farmer acceptance, and when should stock be restored?
-   Confirm the acceptance-time stock deduction policy and behavior if one item is out of stock.
-   Is email verification required in the first release?
-   Is an administrator role required?

The order model, same-farmer grouping, item-level cancellation, and customer-confirmed price-change rules are confirmed. Resolve the remaining policies and synchronize System Design and HLD before creating the final database schema.
