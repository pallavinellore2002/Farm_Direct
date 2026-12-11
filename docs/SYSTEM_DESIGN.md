# FarmDirect -- System Design

## 1. Purpose

This document defines the overall technical plan for FarmDirect. It
records the problem being solved, intended users, scope, major
requirements, architectural decisions, data and security principles,
operational concerns, and assumptions that guide implementation.

This is the broadest of the three design documents. HLD describes the
major architectural components; LLD describes the implementation details
of each component.

## 2. Project Overview

FarmDirect is a web portal that enables local farmers to list
agricultural products and allows customers to discover those products
and submit order requests directly to farmers.

The first release is a focused marketplace and order-request system. It
does not process online payments or arrange third-party delivery.
Customers and farmers coordinate fulfilment directly.

### 2.1 Problem Statement

Farmers may have difficulty reaching nearby customers and communicating
current stock, prices, and availability. Customers may have difficulty
discovering what local farmers currently offer. FarmDirect provides a
shared portal for product discovery and direct order requests.

### 2.2 Goals

-   Allow customers and farmers to register and sign in securely.
-   Allow farmers to maintain a profile and manage their own product
    listings.
-   Allow customers to browse, search, and filter available products.
-   Allow customers to add multiple products from the same farmer to one order.
-   Create separate orders when a customer's cart contains products from different farmers.
-   Allow farmers to review and accept or reject an order as a whole.
-   Allow customers to cancel an individual product item without automatically cancelling the other items in the same order.
-   Support farmer-proposed price changes that require customer confirmation before order acceptance.
-   Preserve data ownership and enforce role-based permissions.
-   Provide a maintainable, testable application using the selected
    technology stack.

### 2.3 Non-goals for the initial release

-   Online payment processing, refunds, or payment settlement.
-   Automated delivery assignment, route optimization, or live courier
    tracking.
-   A single order containing products from multiple farmers. Products from different farmers are split into separate orders.
-   Ratings, reviews, chat, coupons, subscriptions, or loyalty points.
-   Native Android or iOS applications.
-   Complex inventory forecasting or accounting.
-   Government identity verification or formal agricultural
    certification.

These may be considered later only after the core workflow is stable.

## 3. Users and Roles

### 3.1 Visitor

A visitor is not signed in.

-   Can view public product listings and product details.
-   Can search and filter public listings.
-   Must register or sign in before placing an order.
-   Cannot access protected dashboards or modify data.

### 3.2 Customer

A customer is a registered user with the customer role.

-   Can sign in and manage their own profile.
-   Can browse available products and farmer information.
-   Can submit order requests.
-   Can view only their own orders.
-   Can cancel an individual order item when its status and cancellation rules permit it.
-   Can confirm or decline a farmer-proposed price change for an individual item.
-   Can view the overall order status and the status of each item.
-   Cannot create or manage farmer product listings.

### 3.3 Farmer

A farmer is a registered user with the farmer role.

-   Can maintain their farmer profile.
-   Can create, read, update, and delete their own product listings,
    subject to order-history restrictions.
-   Can update product availability and stock.
-   Can view orders containing their products.
-   Can propose a revised price for an item when the current listing price has changed since the customer submitted the request.
-   Can accept or reject the whole order after any required customer price confirmations are complete.
-   Can update permitted fulfilment statuses for accepted orders.
-   Cannot manage another farmer's products or orders.

### 3.4 Administrator

An administrator role is not required for the first release unless
explicitly added during implementation. Database and API design should
not assume that ordinary users can perform administrative actions.

## 4. Scope and Functional Requirements

### 4.1 Authentication and user management

-   Register with name, email, password, and selected role.
-   Validate required fields and email format.
-   Enforce unique email addresses.
-   Hash passwords using a secure password-hashing algorithm; never
    store plaintext passwords.
-   Sign in and issue a time-limited access token.
-   Authenticate protected requests.
-   Enforce role permissions on the backend.
-   Provide a safe logout strategy appropriate to the chosen
    token-storage approach.
-   Do not allow a user to promote their own role through profile
    updates.

### 4.2 Farmer profile management

-   Create or complete a farmer profile.
-   Store farm name, location, contact details, and optional
    description.
-   Allow the owner to view and update their own profile.
-   Expose only intended public profile fields to customers.

### 4.3 Product management

A product listing should include, at minimum:

-   Product identifier.
-   Owning farmer.
-   Product name and description.
-   Category.
-   Price and price unit (initially price per kilogram where
    appropriate).
-   Available quantity and quantity unit.
-   Optional image URL or image reference.
-   Availability status.
-   Created and updated timestamps.

Farmers can manage only their own listings. The API must validate
positive prices and non-negative quantities. Product availability must
be consistent with stock.

### 4.4 Product discovery

-   List active and available products.
-   Search by product name.
-   Filter by category and, where practical, farmer location.
-   Support pagination and deterministic sorting.
-   Return public farmer information needed for product discovery.
-   Do not expose private account fields or password hashes.

### 4.5 Order requests and item-level management

-   A signed-in customer can add one or more products from the same farmer to a single order.
-   If a cart contains products from different farmers, the backend creates one separate order per farmer. Cross-farmer fulfilment is not combined into one order.
-   Each order contains one or more order items. Each item identifies a product, requested quantity, unit, price information, and its own status.
-   The farmer reviews and accepts or rejects the order as a whole; the farmer does not accept only selected items in the initial workflow.
-   The customer can cancel an individual item without automatically cancelling the other items in that order, subject to the cancellation policy.
-   The overall order status is derived from or kept consistent with the statuses of its items.
-   The backend validates product availability, quantity, ownership, and stock.
-   Stock changes must be performed transactionally to prevent overselling.

### 4.6 Product price changes during an order

-   The product listing always displays the farmer's current selling price. Farmers may update this price as market conditions change.
-   When a customer submits an order, the backend records the price shown/quoted for each item at that time. This is an order quote, not a promise that the farmer must keep the listing price forever.
-   Before accepting the order, the farmer compares the quoted item price with the current product price.
-   If the price has changed, the farmer proposes the updated price for the affected item.
-   The customer must confirm or decline the proposed price. The system must never silently replace the quoted price with the new price.
-   If the customer declines, the affected item can be cancelled while the other items in the same order continue, provided at least one item remains eligible for processing.
-   The final agreed price is recorded for the item and used for the order total.

### 4.7 Order and item status model

Order-level statuses describe the overall request, for example:

-   `PENDING_FARMER_REVIEW`: submitted and waiting for the farmer.
-   `AWAITING_CUSTOMER_CONFIRMATION`: at least one item has a proposed price awaiting the customer's decision.
-   `ACCEPTED`: farmer accepted the remaining eligible items and stock handling succeeded.
-   `REJECTED`: farmer rejected the whole order.
-   `CANCELLED`: all items were cancelled or the customer cancelled the whole order.
-   `COMPLETED`: all non-cancelled accepted items were fulfilled.

Item-level statuses are maintained separately so one item can be cancelled without cancelling the others. The detailed allowed values and transitions are specified in LLD. Backend business logic, not frontend button visibility, enforces all transitions.

The initial stock policy is to re-check and deduct stock transactionally when the farmer accepts the order. Pending requests do not reserve stock. The exact policy for cancellation after acceptance and stock restoration remains to be finalized before database implementation.

## 5. Non-functional Requirements

### 5.1 Security

-   Hash passwords with Argon2 or bcrypt using a maintained library.
-   Use signed, expiring JWT access tokens and validate signature,
    expiry, and claims.
-   Enforce authorization on every protected backend operation.
-   Validate all input on the server, even if React also validates it.
-   Use parameterized ORM/database operations.
-   Keep secrets in environment variables; never commit `.env`.
-   Configure CORS for known frontend origins, not unrestricted
    production access.
-   Use HTTPS in production.
-   Avoid leaking stack traces, SQL, tokens, or sensitive data in API
    errors and logs.
-   Apply sensible request-size limits and pagination limits.
-   Protect against IDOR by checking resource ownership on every read
    and write.

### 5.2 Reliability and data integrity

-   Use database transactions for multi-step order and stock operations.
-   Enforce foreign keys, unique constraints, and appropriate check
    constraints where supported.
-   Use decimal/fixed-point storage for money, not floating-point types.
-   Store timestamps consistently, preferably UTC, and convert for
    display.
-   Handle database failures without returning misleading success
    responses.
-   Add automated tests for critical business rules and authorization.

### 5.3 Performance

-   Add indexes for frequently queried fields such as email, product
    category, availability, farmer ID, customer ID, and order status
    where justified.
-   Paginate product and order lists.
-   Avoid loading unbounded records.
-   Select only fields required by each response.
-   Add caching only if measurements show it is useful; it is not
    required for the first release.

### 5.4 Maintainability and testability

-   Separate API routing, validation schemas, business services, and
    data access.
-   Keep configuration outside source code.
-   Use clear naming, type hints, and consistent error handling.
-   Write unit tests for services and integration tests for API/database
    behavior.
-   Maintain this documentation when design decisions change.

### 5.5 Usability and accessibility

-   Provide responsive layouts for desktop and mobile browsers.
-   Label form fields and show actionable validation messages.
-   Use clear loading, empty, success, and error states.
-   Do not communicate status using color alone.
-   Use semantic HTML and keyboard-accessible controls.

## 6. Technology Stack

  -----------------------------------------------------------------------
  Layer                   Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Frontend                HTML5, CSS3,            User interface and
                          JavaScript, React       interactions

  Frontend tooling        Vite                    Development server and
                                                  production build

  HTTP communication      Fetch API (or a small   React-to-FastAPI
                          HTTP client wrapper)    requests

  Backend                 Python, FastAPI         REST API and
                                                  application logic

  Validation              Pydantic                Request and response
                                                  validation

  ORM                     SQLAlchemy              Database mapping and
                                                  queries

  Database driver         MySQL-compatible Python MySQL connectivity
                          driver                  

  Database                MySQL 8.x               Persistent relational
                                                  data

  Authentication          JWT and secure password Authentication and
                          hashing                 access control

  Testing                 pytest and HTTPX        Unit and API tests

  Version control         Git and GitHub          Change history and
                                                  collaboration
  -----------------------------------------------------------------------

Version numbers should be selected and pinned in the dependency files
when implementation begins. Do not assume that examples in this document
specify exact package versions.

## 7. Architectural Principles and Decisions

1.  Use a client-server architecture: React is the client; FastAPI is
    the API server.
2.  Use REST-style JSON APIs under a versioned prefix such as `/api/v1`.
3.  Keep business rules in service functions/classes rather than inside
    route handlers.
4.  Keep data access in repository functions/classes where this
    separation is useful.
5.  Use Pydantic schemas for external request and response contracts.
6.  Use SQLAlchemy models for relational persistence.
7.  Enforce authorization in FastAPI, never only in the UI.
8.  Use database transactions for operations that update both orders and
    inventory.
9.  Use one farmer per order in the initial release. A customer ordering
    from two farmers creates two separate orders.
10. Do not implement payment or delivery integrations in the first
    release.

## 8. High-level Data Concepts

The initial domain contains these entities:

-   User: login identity, email, password hash, and role.
-   FarmerProfile: farmer-specific public/business information linked to
    a user.
-   Category: controlled product classification.
-   Product: a farmer-owned listing with price, quantity, and
    availability.
-   Order: a customer request associated with one farmer.
-   OrderItem: one product line within an order, including quantity, item-level status, and quoted/proposed/final price information.

The confirmed model is one order with one or more items from a single farmer. If a customer selects products from multiple farmers, the backend creates separate orders grouped by farmer. The physical schema will be detailed later in DATABASE.md and ER_DIAGRAM.md.

## 9. Main Business Rules

-   Email addresses are unique after normalization (trim whitespace and
    apply a consistent case-insensitive policy).
-   Passwords are never returned by APIs.
-   A user has one role in the initial release: `CUSTOMER` or `FARMER`.
-   Only farmers can create product listings.
-   A farmer can modify only products they own.
-   Customers can order only products that are active and available.
-   Requested quantity must be greater than zero.
-   Price must be non-negative; a sellable product should have a
    positive price.
-   Currency is INR for the initial release.
-   Money is stored using `DECIMAL`, not binary floating point.
-   Order totals are calculated by the backend.
-   The current product listing price may change at any time. Each order item records its quoted price, any farmer-proposed price, and the final customer-confirmed price so the system never changes an order amount silently.
-   Stock updates and order acceptance are atomic.
-   Backend authorization is checked for every resource access.
-   Deleting a product with historical orders must not destroy order
    history; prefer deactivation/soft deletion or restrict deletion.

## 10. Security and Privacy Boundaries

### Public data

-   Product name, description, category, public price, availability, and
    public farmer display details.
-   Public farmer location at the level intentionally chosen by the
    product owner.

### Private data

-   Password hash, authentication tokens, private contact information
    where not intended for public display, and account-management data.
-   Customer order history.
-   Any internal operational or security logs.

Never include password hashes or authentication secrets in API
responses. Avoid collecting personal data that is not needed for the
service.

## 11. Error-handling Strategy

Use consistent HTTP status codes and a predictable JSON error shape.

Typical cases:

-   `400 Bad Request`: invalid business operation.
-   `401 Unauthorized`: missing or invalid authentication.
-   `403 Forbidden`: authenticated user lacks permission.
-   `404 Not Found`: resource does not exist or is not visible to the
    caller.
-   `409 Conflict`: duplicate email, insufficient stock, or invalid
    state transition.
-   `422 Unprocessable Entity`: request validation failure.
-   `500 Internal Server Error`: unexpected server-side failure.

Do not reveal whether a private resource belongs to another user if that
would expose information; returning 404 can be appropriate for
ownership-protected resources.

## 12. Testing Strategy

-   Unit tests: validation helpers, price calculations, order transition
    rules, and service logic.
-   API tests: registration, login, product CRUD, product listing, and
    order flows.
-   Authorization tests: customer cannot create products; farmer cannot
    edit another farmer's products; customer cannot view another
    customer's orders.
-   Database integration tests: constraints, transactions, rollback, and
    concurrent stock updates.
-   Frontend tests/manual checks: form validation, loading states, empty
    states, protected navigation, and API error display.
-   End-to-end scenario: register farmer → add product → register
    customer → browse product → request order → farmer accepts →
    customer sees updated status.

## 13. Deployment and Environments

Maintain separate local development and production configuration.

Local development: - React/Vite development server. - FastAPI
development server. - Local MySQL database. - Local `.env` file excluded
from Git.

Production (future): - Frontend served over HTTPS. - FastAPI deployed as
an application service. - Managed or securely hosted MySQL. -
Environment-specific secrets and restricted database access. - Database
backups and basic monitoring/logging.

The initial project does not require Docker or cloud deployment to
complete local development.

## 14. Risks and Mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Overselling stock                   Re-check and update stock in a
                                      transaction with appropriate row
                                      locking

  Unauthorized product modification   Check authenticated farmer identity
                                      against product owner

  Duplicate accounts                  Unique normalized email constraint

  Price changes after order           Record the quoted price, require
                                      customer confirmation of a revised
                                      price, and retain the final agreed
                                      price per item

  Exposed secrets                     `.env` ignored by Git; use
                                      `.env.example` for placeholders

  Unbounded listing queries           Pagination and query limits

  Invalid order transitions           Centralized service-level state
                                      machine

  Accidental loss of order history    Restrict hard deletion; preserve
                                      historical records
  -----------------------------------------------------------------------

## 15. Confirmed Decisions

The following order and pricing decisions are confirmed for the initial release:

1. A farmer can list many products using the same product-listing feature.
2. One order belongs to one customer and one farmer.
3. One order can contain multiple products from that farmer.
4. Products from different farmers are split into separate orders.
5. The farmer accepts or rejects the order as a whole.
6. A customer can cancel an individual item without automatically cancelling the other items in the order, subject to the cancellation policy.
7. A farmer may change the current product listing price.
8. If the price changes after an order is submitted but before acceptance, the farmer proposes the revised price and the customer must confirm or decline it. The system never silently changes the customer's quoted amount.
9. The first release uses the six logical entities: User, FarmerProfile, Category, Product, Order, and OrderItem. The detailed physical schema will be designed later in DATABASE.md and ER_DIAGRAM.md.

## 16. Assumptions and Open Decisions

Confirm these before or during implementation:

1.  Initial service area: one local region or unrestricted location-based discovery?
2.  Product quantity units supported in the first release.
3.  Whether customer phone number is mandatory.
4.  Whether farmer location is free text initially or structured city/district/pincode.
5.  Whether product images are included in the first release.
6.  Cancellation policy after farmer acceptance and whether stock is restored.
7.  Whether email verification and password reset are in the first release.
8.  Whether an administrator role is required.

Record the chosen answers in this document and keep HLD and LLD
consistent.

## 17. Document Relationships

-   `SYSTEM_DESIGN.md`: overall requirements, principles, decisions,
    risks, and boundaries.
-   `HLD.md`: architecture, component responsibilities, deployment view,
    and major flows.
-   `LLD.md`: database schema, API contracts, validation, service logic,
    authorization, and detailed workflows.


