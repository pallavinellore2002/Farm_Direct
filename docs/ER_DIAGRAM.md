# FarmDirect — Entity Relationship Diagram

**Database:** MySQL 8.x / InnoDB  
**Design version:** Proposed v1 baseline

## 1. ER diagram

The diagram shows the eight tables in the proposed FarmDirect database and their principal relationships. `users` has two different roles in the order relationship: customer and farmer.

```mermaid
erDiagram
    USERS ||--o{ EMAIL_VERIFICATION_TOKENS : "requests"
    USERS ||--o| FARMER_PROFILES : "has"
    USERS ||--o{ PRODUCTS : "owns as farmer"
    CATEGORIES ||--o{ PRODUCTS : "classifies"
    PRODUCTS ||--o{ PRODUCT_IMAGES : "has"
    USERS ||--o{ ORDERS : "places as customer"
    USERS ||--o{ ORDERS : "receives as farmer"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    PRODUCTS ||--o{ ORDER_ITEMS : "referenced by"
    USERS o|--o{ ORDER_ITEMS : "cancels"

    USERS {
        BIGINT id PK
        VARCHAR name
        VARCHAR email
        VARCHAR normalized_email UK
        VARCHAR phone_number
        VARCHAR password_hash
        VARCHAR role
        DATETIME email_verified_at
        BOOLEAN is_active
        DATETIME created_at
        DATETIME updated_at
    }

    EMAIL_VERIFICATION_TOKENS {
        BIGINT id PK
        BIGINT user_id FK
        CHAR token_hash UK
        DATETIME expires_at
        DATETIME used_at
        DATETIME created_at
    }

    FARMER_PROFILES {
        BIGINT id PK
        BIGINT user_id FK_UK
        VARCHAR farm_name
        TEXT description
        VARCHAR address_line
        VARCHAR village_or_area
        VARCHAR district
        VARCHAR state
        VARCHAR pincode
        DATETIME created_at
        DATETIME updated_at
    }

    CATEGORIES {
        BIGINT id PK
        VARCHAR name UK
        VARCHAR description
        BOOLEAN is_active
        DATETIME created_at
        DATETIME updated_at
    }

    PRODUCTS {
        BIGINT id PK
        BIGINT farmer_id FK
        BIGINT category_id FK
        VARCHAR name
        TEXT description
        DECIMAL price_per_kg
        VARCHAR unit
        DECIMAL available_quantity_kg
        BOOLEAN is_available
        BOOLEAN is_active
        DATETIME created_at
        DATETIME updated_at
    }

    PRODUCT_IMAGES {
        BIGINT id PK
        BIGINT product_id FK
        VARCHAR image_url
        VARCHAR storage_key UK
        VARCHAR alt_text
        SMALLINT display_order
        BOOLEAN is_primary
        DATETIME created_at
    }

    ORDERS {
        BIGINT id PK
        BIGINT customer_id FK
        BIGINT farmer_id FK
        VARCHAR status
        DECIMAL quoted_total_amount
        DECIMAL final_total_amount
        VARCHAR customer_note
        DATETIME accepted_at
        DATETIME rejected_at
        DATETIME completed_at
        DATETIME created_at
        DATETIME updated_at
    }

    ORDER_ITEMS {
        BIGINT id PK
        BIGINT order_id FK
        BIGINT product_id FK
        VARCHAR product_name_snapshot
        DECIMAL quantity_kg
        VARCHAR unit
        DECIMAL quoted_unit_price
        DECIMAL proposed_unit_price
        DECIMAL final_unit_price
        DECIMAL line_total
        VARCHAR status
        BIGINT cancelled_by_user_id FK
        VARCHAR cancellation_reason
        DATETIME cancelled_at
        DATETIME stock_restored_at
        DATETIME created_at
        DATETIME updated_at
    }
```

## 2. Relationship explanation

| Relationship | Cardinality | Explanation |
|---|---|---|
| `users` → `email_verification_tokens` | One-to-many | A user can receive multiple verification tokens over time; each token belongs to one user. |
| `users` → `farmer_profiles` | One-to-zero-or-one | A farmer user has at most one farmer profile. A customer does not need one. |
| `users` → `products` | One-to-many | A farmer can publish many products; each product has one owning farmer. |
| `categories` → `products` | One-to-many | A category can classify many products; each product belongs to one category. |
| `products` → `product_images` | One-to-many | A product can have multiple images; each image record belongs to one product. |
| `users` → `orders` as customer | One-to-many | A customer can place many orders. |
| `users` → `orders` as farmer | One-to-many | A farmer can receive many orders. |
| `orders` → `order_items` | One-to-many | An order contains one or more product lines. |
| `products` → `order_items` | One-to-many | A product can be referenced by many historical order items. |
| `users` → `order_items` as cancellation actor | One-to-many, optional | A user may be recorded as the farmer or customer who cancelled an item. An item has zero or one recorded cancellation actor. |

## 3. Important business rules represented by the diagram

1. A cart with products from different farmers becomes multiple `orders`, one per farmer. Each order contains only products owned by its `farmer_id`.
2. `order_items` is necessary because a single order can contain multiple products and each product line has its own quantity, price negotiation, and status.
3. Product listing prices can change. `quoted_unit_price`, `proposed_unit_price`, and `final_unit_price` preserve the price history for each order item.
4. `quantity_kg` and `available_quantity_kg` use decimal precision and are measured in kg in v1.
5. Pending orders do not reserve stock. The farmer acceptance transaction deducts stock after checking availability.
6. Customers can cancel an item only before farmer acceptance. After acceptance, only the farmer can cancel an accepted item.
7. When a farmer cancels an accepted item, the backend restores the item's quantity to product stock and records `stock_restored_at` in the same transaction. This prevents a retry from restoring stock twice.
8. Email verification is mandatory. `users.email_verified_at` records verification state, while `email_verification_tokens` stores only token hashes and expiry/use metadata.
9. Phone number is mandatory and stored in `users.phone_number`; it is not duplicated in `farmer_profiles`.
10. Product image files live in file/object storage. `product_images` stores their URL/key and display metadata.

## 4. Important constraints not fully visible in a basic ER diagram

Some business constraints require application/service logic in addition to foreign keys:

- `users.role` must be `FARMER` for rows in `farmer_profiles` and for the `farmer_id` in products/orders.
- `users.role` must be `CUSTOMER` for `orders.customer_id`.
- Every `order_items.product_id` in an order must belong to the farmer referenced by that order. The order-creation service validates this before insert.
- An order must have at least one order item. The order-creation transaction ensures the parent and its items are committed together.
- At most one product image should be primary for a product. The product-image service enforces this transactionally.
- Order and item status transitions must follow the workflow documented in `DATABASE.md` and `LLD.md`.
- A farmer cancellation after acceptance must restore stock exactly once. The stock update and item status update must be atomic.

## 5. Files in this database-design stage

- `DATABASE.md` — detailed table definitions, column types, constraints, indexes, transaction rules, and implementation notes.
- `ER_DIAGRAM.md` — entity relationship diagram and explanation of cardinalities and business constraints.

The next implementation step after reviewing these two documents is to create the MySQL database and tables, then map the schema into SQLAlchemy models.
