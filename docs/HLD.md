# FarmDirect -- High-Level Design (HLD)

## 1. Purpose

This document describes the major building blocks of FarmDirect and how
they interact. It focuses on architecture and component
responsibilities, not line-by-line code.

## 2. Scope

The architecture covers:

-   React web application.
-   FastAPI REST backend.
-   MySQL relational database.
-   Authentication and role-based authorization.
-   Farmer profiles and product listings.
-   Product discovery.
-   Customer order requests and farmer order management.

Online payment, courier integrations, and native mobile applications are
outside the initial scope.

## 3. Architecture Style

FarmDirect uses a three-tier client-server architecture:

1.  Presentation tier: React application in the browser.
2.  Application tier: FastAPI application containing API, validation,
    business services, and data-access components.
3.  Data tier: MySQL database.

The initial release is a modular monolith: one backend application
organized into modules. This is simpler to build, test, and deploy than
microservices and is appropriate for the project scope.

## 4. System Context

``` mermaid
flowchart LR
    Visitor[Visitor]
    Customer[Customer]
    Farmer[Farmer]
    Browser[React Web Application]
    API[FarmDirect FastAPI Backend]
    DB[(MySQL Database)]

    Visitor --> Browser
    Customer --> Browser
    Farmer --> Browser
    Browser <-->|HTTPS / JSON REST API| API
    API <-->|SQLAlchemy / SQL| DB
```

### External actors

-   Visitor: explores public listings.
-   Customer: browses products and creates order requests.
-   Farmer: manages profile, products, and incoming orders.

## 5. Technology Architecture

  -----------------------------------------------------------------------
  Component               Technology              Responsibility
  ----------------------- ----------------------- -----------------------
  Browser UI              HTML, CSS, JavaScript,  Render pages and handle
                          React                   user interactions

  Build/dev tool          Vite                    Local development and
                                                  optimized frontend
                                                  build

  API server              Python, FastAPI         HTTP endpoints and
                                                  request lifecycle

  API schemas             Pydantic                Parse and validate
                                                  input; shape output

  ORM                     SQLAlchemy              Map Python models to
                                                  relational tables

  DB driver               MySQL Python driver     Communicate with MySQL

  Database                MySQL 8.x               Persist application
                                                  data

  Authentication          JWT + Argon2/bcrypt     Verify identity and
                                                  protect routes

  Testing                 pytest, HTTPX           Test backend behavior
                                                  and APIs
  -----------------------------------------------------------------------

## 6. Component Architecture

``` mermaid
flowchart TB
    subgraph Frontend[React Frontend]
        Pages[Pages]
        Components[Reusable Components]
        State[Component State / Hooks]
        APIClient[API Client]
        Pages --> Components
        Pages --> State
        State --> APIClient
    end

    subgraph Backend[FastAPI Backend]
        Routes[API Routers]
        Dependencies[Auth and DB Dependencies]
        Schemas[Pydantic Schemas]
        Services[Business Services]
        Repositories[Repositories / Data Access]
        Models[SQLAlchemy Models]
        Routes --> Dependencies
        Routes --> Schemas
        Routes --> Services
        Services --> Repositories
        Repositories --> Models
    end

    Database[(MySQL)]
    APIClient <-->|HTTP JSON| Routes
    Models <-->|SQL| Database
```

### 6.1 Frontend responsibilities

-   Render public pages, authentication pages, farmer dashboard, and
    customer pages.
-   Collect form input and provide immediate user feedback.
-   Call backend endpoints through a shared API client.
-   Keep authentication state and handle protected navigation.
-   Display loading, empty, success, and error states.
-   Never make the frontend the authority for permissions or prices.

Suggested page groups:

-   Public: Home, Product Listing, Product Details.
-   Authentication: Register, Login.
-   Customer: Customer Dashboard, My Orders, Profile.
-   Farmer: Farmer Dashboard, My Products, Add/Edit Product, Incoming
    Orders, Farmer Profile.

### 6.2 Backend responsibilities

-   Expose versioned REST endpoints under `/api/v1`.
-   Authenticate users and authorize actions.
-   Validate incoming data.
-   Apply business rules.
-   Read and write database records.
-   Execute transactions for order and stock changes.
-   Return consistent JSON responses and HTTP status codes.
-   Log operational errors without exposing secrets.

Suggested backend modules:

-   `auth`: registration, login, current-user identity.
-   `farmers`: farmer profile.
-   `categories`: product categories.
-   `products`: product creation, update, deletion/deactivation, listing
    and search.
-   `orders`: order creation, listing, acceptance, rejection,
    cancellation and completion.

### 6.3 Database responsibilities

-   Store users, farmer profiles, categories, products, orders, and
    order items (if the selected order model uses them).
-   Enforce primary keys, foreign keys, uniqueness, and data
    constraints.
-   Support transactional order and stock operations.
-   Provide indexes for common access patterns.

## 7. Logical Data Architecture

Suggested logical relationships:

``` mermaid
erDiagram
    USERS ||--o| FARMER_PROFILES : has
    USERS ||--o{ PRODUCTS : owns
    CATEGORIES ||--o{ PRODUCTS : classifies
    USERS ||--o{ ORDERS : places
    USERS ||--o{ ORDERS : receives_as_farmer
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : referenced_by

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role
    }
    FARMER_PROFILES {
        int id PK
        int user_id FK
        string farm_name
        string location
    }
    CATEGORIES {
        int id PK
        string name UK
    }
    PRODUCTS {
        int id PK
        int farmer_id FK
        int category_id FK
        string name
        decimal price
        decimal quantity
        boolean is_available
    }
    ORDERS {
        int id PK
        int customer_id FK
        int farmer_id FK
        string status
        decimal total_amount
    }
    ORDER_ITEMS {
        int id PK
        int order_id FK
        int product_id FK
        decimal quantity
        decimal quoted_unit_price
        decimal proposed_unit_price
        decimal final_unit_price
        string item_status
    }
```

This is a logical model, not the final SQL schema. One order contains one or more items, and all products in an order must belong to the same farmer. The quoted, proposed, and final prices support customer confirmation when a farmer changes a listing price. Exact columns, constraints, indexes, and delete behavior will be finalized later in DATABASE.md and ER_DIAGRAM.md.

## 8. Request and Response Flow

Example: customer requests the product listing.

``` mermaid
sequenceDiagram
    actor Customer
    participant UI as React Browser
    participant API as FastAPI
    participant Service as Product Service
    participant Repo as Product Repository
    participant DB as MySQL

    Customer->>UI: Open products page
    UI->>API: GET /api/v1/products
    API->>Service: Validate filters and pagination
    Service->>Repo: Fetch available products
    Repo->>DB: SELECT product data
    DB-->>Repo: Matching rows
    Repo-->>Service: Product records
    Service-->>API: Product response data
    API-->>UI: 200 JSON response
    UI-->>Customer: Render product cards
```

General request lifecycle:

1.  Browser sends an HTTP request.
2.  FastAPI matches the HTTP method and path to a route.
3.  Dependencies provide shared resources such as a database session and
    authenticated user.
4.  Pydantic validates request data.
5.  The route calls a service.
6.  The service applies business rules and calls data-access code.
7.  SQLAlchemy executes database operations.
8.  The result is converted to a response schema.
9.  FastAPI serializes the response to JSON and sends an HTTP response.
10. React updates the UI.

## 9. Authentication Architecture

``` mermaid
sequenceDiagram
    actor User
    participant UI as React
    participant API as FastAPI
    participant Auth as Authentication Service
    participant DB as MySQL

    User->>UI: Submit email and password
    UI->>API: POST /api/v1/auth/login
    API->>Auth: Validate credentials
    Auth->>DB: Find user by normalized email
    DB-->>Auth: User record and password hash
    Auth->>Auth: Verify password hash
    Auth-->>API: Signed access token
    API-->>UI: Token and safe user data
    UI->>API: Protected request + Bearer token
    API->>Auth: Verify token and load identity
    Auth-->>API: Authenticated user and role
    API-->>UI: Authorized response or 401/403
```

-   Registration stores a password hash, never the original password.
-   Login verifies the submitted password against the stored hash.
-   The backend issues a signed, expiring access token.
-   Protected API requests send the token in the
    `Authorization: Bearer <token>` header.
-   FastAPI validates the token and obtains the user identity and role.
-   Every protected operation performs the required ownership and role
    checks.
-   Token storage in the browser must be selected deliberately. Avoid
    long-lived tokens in local storage where possible; consider secure,
    HttpOnly cookies with CSRF protections, or a carefully scoped
    short-lived token strategy.

## 10. Product Creation Flow

``` mermaid
sequenceDiagram
    actor Farmer
    participant UI as React
    participant API as FastAPI
    participant Auth as Auth Dependency
    participant Service as Product Service
    participant DB as MySQL

    Farmer->>UI: Submit product form
    UI->>API: POST /api/v1/products + access token
    API->>Auth: Verify token and farmer role
    Auth-->>API: Authenticated farmer
    API->>Service: Validate business rules
    Service->>DB: Insert farmer-owned product
    DB-->>Service: Created product
    Service-->>API: Product result
    API-->>UI: 201 Created + JSON
    UI-->>Farmer: Show success and new listing
```

The backend derives the farmer ID from the authenticated identity. It
must not trust a farmer ID supplied by the browser to establish
ownership.

## 11. Order, Pricing, and Inventory Architecture

An order is a customer request to one farmer and may contain multiple products owned by that farmer. If a customer's cart contains products from different farmers, the frontend groups the cart by farmer and the backend creates a separate order for each farmer.

The farmer reviews the order as a whole. Before acceptance, the farmer checks the current listing prices against the prices quoted when the customer submitted the order. If a price changed, the farmer proposes the new price for the affected item. The customer must confirm or decline that proposal. A declined item can be cancelled without automatically cancelling the other items in the order. Once all remaining items have valid confirmed prices, the farmer can accept or reject the order as a whole.

``` mermaid
flowchart TD
    A[Customer selects products] --> B[Group cart by farmer]
    B --> C[Create one order per farmer]
    C --> D[Create order items with quoted prices]
    D --> E[Farmer reviews whole order]
    E --> F{Any current price changed?}
    F -- No --> J[Farmer accepts or rejects order]
    F -- Yes --> G[Farmer proposes revised item price]
    G --> H[Customer confirms or declines affected item]
    H --> I{Customer decision}
    I -- Confirms --> J
    I -- Declines --> K[Cancel only affected item]
    K --> J
    J --> L{Farmer accepts?}
    L -- Yes --> M[Re-check and deduct stock transactionally]
    L -- No --> N[Reject whole order]
    M --> O[Order processing]
```

Inventory acceptance is transactional:

1. Begin a database transaction.
2. Load the order and verify its current state and farmer ownership.
3. Lock or safely re-check every remaining product row needed by the order.
4. Verify each item's requested quantity is still available.
5. Deduct all applicable quantities and update order/item states in the same transaction.
6. Commit only if every required operation succeeds; otherwise roll back the entire acceptance.

This prevents partial stock deductions and overselling. Pending requests do not reserve stock. Cancellation after acceptance and stock restoration require a policy decision before implementation.

## 12. API Grouping

Initial endpoint groups (exact request/response schemas are defined in
LLD):

  -------------------------------------------------------------------------
  Group                   Example base path         Responsibility
  ----------------------- ------------------------- -----------------------
  Authentication          `/api/v1/auth`            Register, login,
                                                    current user

  Farmers                 `/api/v1/farmers`         Farmer profile

  Categories              `/api/v1/categories`      Product categories

  Products                `/api/v1/products`        Product CRUD and
                                                    discovery

  Customer orders         `/api/v1/orders`          Create and view own
                                                    orders

  Farmer orders           `/api/v1/farmer/orders`   View and process
                                                    received orders
  -------------------------------------------------------------------------

## 13. Error and Response Architecture

-   Use HTTP status codes consistently.
-   Use Pydantic response models to avoid returning internal ORM fields.
-   Return field-level validation information for invalid input.
-   Use `401` for unauthenticated requests and `403` for authenticated
    users without permission.
-   Use `404` for missing or intentionally hidden resources.
-   Use `409` for duplicate/conflicting operations, insufficient stock,
    or invalid state transitions.
-   Log unexpected server errors with a request/correlation identifier
    where practical.
-   Never return stack traces, SQL statements, secrets, or password
    hashes to the browser.

## 14. Security Architecture

-   Password hashing with Argon2 or bcrypt.
-   JWT signature and expiry validation.
-   Role-based and ownership-based authorization.
-   Backend validation for every write operation.
-   SQLAlchemy/parameterized queries.
-   Restricted CORS origins.
-   HTTPS in production.
-   Secrets managed outside source control.
-   Safe error responses and privacy-conscious logging.
-   Database least-privilege account for the application.

## 15. Deployment View

Local development:

``` mermaid
flowchart LR
    Browser[Browser :5173] <-->|Vite dev server| Frontend[React source]
    Browser -->|HTTP API :8000| Backend[FastAPI / Uvicorn]
    Backend -->|MySQL connection| DB[(MySQL local database)]
```

Production target (future):

-   Build React into static assets and host them behind HTTPS.
-   Run FastAPI as an application service behind HTTPS/reverse proxy.
-   Use a secured MySQL instance with backups.
-   Configure environment variables separately for each environment.
-   Restrict database network access to the backend service.
-   Add health checks, structured logs, and monitoring.

## 16. Scalability and Future Enhancements

Do not add infrastructure before it is needed. Potential future
enhancements include:

-   Product image storage service.
-   Email or SMS notifications.
-   Location-aware search.
-   Admin moderation.
-   Reviews and ratings.
-   Payment gateway integration.
-   Delivery coordination.
-   Caching for frequently requested public listings.
-   Background tasks for notifications and reports.

## 17. Key Architecture Decisions

  -----------------------------------------------------------------------
  Decision                Initial choice          Reason
  ----------------------- ----------------------- -----------------------
  Backend architecture    Modular monolith        Simpler than
                                                  microservices for this
                                                  scope

  API style               REST + JSON             Straightforward browser
                                                  integration

  Database                MySQL                   Relational data and
                                                  transactional support

  ORM                     SQLAlchemy              Structured data access

  Frontend                React + Vite            Component-based UI and
                                                  fast development

  Authentication          JWT access token        Stateless API
                                                  authentication

  Order model             Multiple items, one     Groups a customer's
                          farmer per order        products for the same
                                                  farmer; separates
                                                  different farmers

  Item cancellation       Item-level status       One item can be
                                                  cancelled without
                                                  cancelling the rest

  Price changes           Customer confirms       Prevents silent price
                          farmer-proposed price   changes after request

  Payment                 Out of scope            Avoids unnecessary
                                                  complexity in first
                                                  release

  Inventory acceptance    Transactional stock     Prevents overselling
                          update                  
  -----------------------------------------------------------------------

## 18. Remaining Assumptions to Confirm

-   Whether customer requests remain pending without reserving stock (the current recommendation is no reservation; re-check at acceptance).
-   Exact cancellation rules after farmer acceptance and whether stock is restored.
-   Supported product quantity units.
-   Whether phone number and email verification are mandatory.
-   Whether administrator features are required.

## 19. Document References

-   `SYSTEM_DESIGN.md`: overall goals, scope, constraints, and
    decisions.
-   `LLD.md`: concrete database design, endpoint contracts, and
    implementation logic.
