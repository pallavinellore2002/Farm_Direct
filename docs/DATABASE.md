# FarmDirect — Database Design

**Status:** Proposed implementation baseline  
**Database:** MySQL 8.x (InnoDB)  
**Currency:** INR (₹)  
**Quantity unit in v1:** kilogram (`kg`)  
**Timestamp convention:** store UTC in `DATETIME(6)`; convert to the user's local timezone for display.

---

## 1. Purpose and scope

This document defines the relational database structure for the first release of FarmDirect. It specifies tables, columns, data types, relationships, constraints, indexes, deletion rules, and the database behaviours required by authentication, product listings, product images, orders, price changes, cancellations, and inventory.

The design follows the agreed business rules:

1. A user registers as either a `CUSTOMER` or a `FARMER`.
2. Every account must have a phone number. Email addresses must be verified before the account can use protected application features (including login to the main application).
3. A farmer can create any number of product listings. Product categories are shared across all farmers.
4. Product quantities are measured in kilograms only in v1.
5. Product images are supported in v1. Image files are stored outside MySQL; the database stores their metadata and storage locations.
6. An order belongs to exactly one customer and one farmer. It can contain multiple products, but all items in that order must belong to that farmer.
7. If a customer's cart contains products from multiple farmers, the backend creates one separate order per farmer.
8. A customer may cancel an item before farmer acceptance. A customer cannot cancel an item after the farmer has accepted the order.
9. A farmer may cancel an accepted item. When this happens, the stock deducted for that item is restored exactly once.
10. A farmer accepts or rejects the order as a whole. Price proposals and customer price decisions happen at item level before acceptance.
11. A listing price can change at any time. An order item preserves the quoted price and any proposed and confirmed price so later listing changes do not rewrite order history.
12. Pending orders do not reserve stock. Stock is checked and deducted in a transaction when the farmer accepts the order.
13. Payment processing and delivery integrations are outside v1 scope.

## 2. Design principles

- Use InnoDB for transactions, row locks, and foreign-key enforcement.
- Use `BIGINT UNSIGNED` auto-increment primary keys consistently.
- Use `DECIMAL`, never `FLOAT` or `DOUBLE`, for money and measured quantities.
- Use `DECIMAL(10,3)` for kilogram quantities and `DECIMAL(10,2)` for INR prices.
- Store a normalized email value and enforce uniqueness on it.
- Store password hashes only; never store plaintext passwords.
- Store email verification tokens as hashes, not as the original token sent by email.
- Preserve order history using snapshots and restrictive foreign keys.
- Use soft deactivation for products instead of deleting products that have order history.
- Enforce business rules in the service layer as well as using database constraints wherever practical.

## 3. Entity inventory

| Table | Purpose | Main relationship |
|---|---|---|
| `users` | Login identity, role, contact details, and email-verification state | Parent of farmer profiles, products, and orders |
| `email_verification_tokens` | Single-use, expiring email verification tokens | Many tokens can belong to one user over time |
| `farmer_profiles` | Public/business information for a farmer | One profile per farmer user |
| `categories` | Product classification | One category can have many products |
| `products` | Farmer-owned product listings and current stock/prices | One farmer and one category per product |
| `product_images` | Image metadata and storage references | One product can have multiple images |
| `orders` | One customer's order submitted to one farmer | One customer, one farmer, many order items |
| `order_items` | Individual product lines and their price/status history | One order item references one product |

There are eight tables in this baseline. `product_images` and `email_verification_tokens` are supporting tables required by the confirmed v1 features; they are not separate business modules.

## 4. Tables and columns

### 4.1 `users`

Stores the identity shared by customers and farmers. Farmer-specific business information belongs in `farmer_profiles`.

| Column | MySQL type | Null? | Key/default | Description |
|---|---|---:|---|---|
| `id` | `BIGINT UNSIGNED` | No | PK, auto increment | Internal user ID |
| `name` | `VARCHAR(120)` | No | | Person's display name |
| `email` | `VARCHAR(255)` | No | Unique | Original/display email, normalized before persistence |
| `normalized_email` | `VARCHAR(255)` | No | Unique | Trimmed, consistently lower-cased email used for lookup and uniqueness |
| `phone_number` | `VARCHAR(20)` | No | Index | Mandatory contact number, stored as text to preserve `+` and leading zeroes |
| `password_hash` | `VARCHAR(255)` | No | | Argon2id/bcrypt hash; never return through the API |
| `role` | `VARCHAR(20)` | No | | `CUSTOMER` or `FARMER` |
| `email_verified_at` | `DATETIME(6)` | Yes | `NULL` | Set when the email is successfully verified |
| `is_active` | `BOOLEAN` | No | `TRUE` | Allows an account to be disabled without deleting history |
| `created_at` | `DATETIME(6)` | No | | Creation time in UTC |
| `updated_at` | `DATETIME(6)` | No | | Last update time in UTC |

**Rules and constraints**

- `normalized_email` must be generated by application code using one consistent normalization function before insert/update. The database unique index is the final protection against duplicates.
- `email` and `normalized_email` must both be present. The application should store a normalized display email consistently; `normalized_email` is the authoritative lookup key.
- `phone_number` is mandatory. It is not made unique in this baseline because the requirement only says it must be present; whether multiple accounts may share a phone number remains a product decision.
- `role` is restricted to `CUSTOMER` or `FARMER` by a `CHECK` constraint and application validation.
- Public registration must never allow a caller to create an administrator role.
- Users whose `email_verified_at` is `NULL` must not access protected application features. Registration and email-verification endpoints remain accessible as needed to complete verification.

**Indexes**

- Unique: `uq_users_normalized_email (normalized_email)`.
- Supporting: `ix_users_phone_number (phone_number)`.
- Supporting: `ix_users_role_active (role, is_active)` only if role-based account administration/listing queries need it.

### 4.2 `email_verification_tokens`

Stores verification-token metadata. The raw token is generated by the backend, emailed to the user, and never stored in the database.

| Column | MySQL type | Null? | Key/default | Description |
|---|---|---:|---|---|
| `id` | `BIGINT UNSIGNED` | No | PK, auto increment | Token record ID |
| `user_id` | `BIGINT UNSIGNED` | No | FK → `users.id` | Account being verified |
| `token_hash` | `CHAR(64)` | No | Unique | SHA-256 hex digest of the random token |
| `expires_at` | `DATETIME(6)` | No | Index | Expiration time in UTC |
| `used_at` | `DATETIME(6)` | Yes | `NULL` | Set after successful use |
| `created_at` | `DATETIME(6)` | No | | Token creation time |

**Rules and constraints**

- Tokens must be generated using a cryptographically secure random generator.
- Compare the hash of the submitted token with `token_hash` using a safe comparison in application code.
- A token is valid only when `used_at IS NULL` and `expires_at` is later than the current UTC time.
- On successful verification, set `users.email_verified_at` and `email_verification_tokens.used_at` in the same transaction.
- Resending verification should invalidate or supersede previous unused tokens for that user. Expired/used records may be cleaned up by a scheduled maintenance task.
- Never log or expose the raw verification token.

**Indexes**

- Unique: `uq_email_tokens_hash (token_hash)`.
- Supporting: `ix_email_tokens_user_expiry (user_id, expires_at)`.

### 4.3 `farmer_profiles`

Stores details shown on a farmer's public profile. Login/contact information remains in `users`.

| Column | MySQL type | Null? | Key/default | Description |
|---|---|---:|---|---|
| `id` | `BIGINT UNSIGNED` | No | PK, auto increment | Profile ID |
| `user_id` | `BIGINT UNSIGNED` | No | Unique FK → `users.id` | Farmer account; one profile per user |
| `farm_name` | `VARCHAR(160)` | No | | Farm/business name |
| `description` | `TEXT` | Yes | `NULL` | Optional farm introduction |
| `address_line` | `VARCHAR(255)` | Yes | `NULL` | Optional address details |
| `village_or_area` | `VARCHAR(120)` | No | | Locality/village |
| `district` | `VARCHAR(120)` | No | | District |
| `state` | `VARCHAR(120)` | No | | State |
| `pincode` | `VARCHAR(10)` | No | | Postal PIN code stored as text |
| `created_at` | `DATETIME(6)` | No | | Creation time |
| `updated_at` | `DATETIME(6)` | No | | Last update time |

**Rules and constraints**

- `user_id` must identify a user whose role is `FARMER`; enforce this in the service layer.
- The unique `user_id` foreign key enforces at most one profile per farmer.
- A farmer profile is created during farmer onboarding or before the farmer can publish products.
- The profile does not duplicate `phone_number`; the verified account contact is read from `users`.

**Indexes**

- Unique: `uq_farmer_profiles_user (user_id)`.
- Supporting: `ix_farmer_profiles_district_area (district, village_or_area)` for location filtering.

### 4.4 `categories`

Provides shared categories such as Vegetables, Fruits, Grains, Pulses, and Herbs.

| Column | MySQL type | Null? | Key/default | Description |
|---|---|---:|---|---|
| `id` | `BIGINT UNSIGNED` | No | PK, auto increment | Category ID |
| `name` | `VARCHAR(100)` | No | Unique | Category name |
| `description` | `VARCHAR(255)` | Yes | `NULL` | Optional description |
| `is_active` | `BOOLEAN` | No | `TRUE` | Whether customers can browse this category |
| `created_at` | `DATETIME(6)` | No | | Creation time |
| `updated_at` | `DATETIME(6)` | No | | Last update time |

**Rules and constraints**

- Category names must be unique after application-level trimming and case normalization.
- Categories referenced by products should be deactivated rather than deleted.
- Initial category records are inserted as seed data.

**Indexes**

- Unique: `uq_categories_name (name)`.
- Supporting: `ix_categories_active_name (is_active, name)`.

### 4.5 `products`

Stores the current listing information and available stock for each farmer-owned product.

| Column | MySQL type | Null? | Key/default | Description |
|---|---|---:|---|---|
| `id` | `BIGINT UNSIGNED` | No | PK, auto increment | Product ID |
| `farmer_id` | `BIGINT UNSIGNED` | No | FK → `users.id` | Owner; must have role `FARMER` |
| `category_id` | `BIGINT UNSIGNED` | No | FK → `categories.id` | Product category |
| `name` | `VARCHAR(160)` | No | | Product name |
| `description` | `TEXT` | Yes | `NULL` | Product details |
| `price_per_kg` | `DECIMAL(10,2)` | No | | Current listing price in INR per kg |
| `unit` | `VARCHAR(10)` | No | `kg` | Fixed to `kg` in v1 |
| `available_quantity_kg` | `DECIMAL(10,3)` | No | `0.000` | Current sellable quantity in kg |
| `is_available` | `BOOLEAN` | No | `TRUE` | Farmer-controlled listing availability |
| `is_active` | `BOOLEAN` | No | `TRUE` | Soft-deactivation flag |
| `created_at` | `DATETIME(6)` | No | | Creation time |
| `updated_at` | `DATETIME(6)` | No | | Last update time |

**Rules and constraints**

- `farmer_id` must reference an active, verified user with role `FARMER`; enforce this in the service layer.
- `category_id` must reference an active category when a product is created or updated.
- `price_per_kg` must be greater than zero.
- `available_quantity_kg` must be zero or greater.
- `unit` must equal `kg` in v1. Keep the column to make the unit explicit and to support an eventual future extension.
- A product is publicly browseable only when `is_active = TRUE`, `is_available = TRUE`, and `available_quantity_kg > 0`.
- Pending orders do not reduce `available_quantity_kg`. Deduct stock only during farmer acceptance after rechecking availability inside a transaction.
- Do not hard-delete products referenced by order items. Set `is_active = FALSE` instead.

**Indexes**

- `ix_products_farmer_active (farmer_id, is_active, created_at)` for a farmer's inventory.
- `ix_products_category_active (category_id, is_active, is_available)` for category browsing.
- `ix_products_browse (is_active, is_available, category_id, price_per_kg)` for common browse/filter patterns. Validate actual query plans before retaining overlapping indexes.

### 4.6 `product_images`

Stores metadata for one or more images belonging to a product. The actual image bytes are stored in a file/object-storage service, not in MySQL.

| Column | MySQL type | Null? | Key/default | Description |
|---|---|---:|---|---|
| `id` | `BIGINT UNSIGNED` | No | PK, auto increment | Image record ID |
| `product_id` | `BIGINT UNSIGNED` | No | FK → `products.id` | Parent product |
| `image_url` | `VARCHAR(2048)` | No | | Public or access-controlled storage URL/path |
| `storage_key` | `VARCHAR(512)` | No | Unique | Object/file key used for replacement and deletion |
| `alt_text` | `VARCHAR(255)` | Yes | `NULL` | Accessible description |
| `display_order` | `SMALLINT UNSIGNED` | No | `0` | Image ordering in the product gallery |
| `is_primary` | `BOOLEAN` | No | `FALSE` | Marks the main product image |
| `created_at` | `DATETIME(6)` | No | | Upload time |

**Rules and constraints**

- Validate file type, file size, and image content before accepting an upload. Do not trust the filename or browser-provided MIME type alone.
- Store only the storage URL/path and metadata in MySQL; do not store large binary files in this table.
- Enforce product ownership in the API: only the owning farmer can add, reorder, or remove images.
- The service layer must ensure at most one primary image per product. MySQL versions do not provide a portable partial unique index for this rule; enforce it transactionally in the service.
- On product deactivation, image records may remain for historical/reference purposes. Delete the stored file only after confirming it is not needed by any retained reference.

**Indexes**

- Unique: `uq_product_images_storage_key (storage_key)`.
- Supporting: `ix_product_images_product_order (product_id, display_order)`.
- Supporting: `ix_product_images_product_primary (product_id, is_primary)`.

### 4.7 `orders`

One row represents a customer's order request to one farmer. A cart containing products from several farmers is split by the backend into multiple rows in this table.

| Column | MySQL type | Null? | Key/default | Description |
|---|---|---:|---|---|
| `id` | `BIGINT UNSIGNED` | No | PK, auto increment | Internal order ID |
| `customer_id` | `BIGINT UNSIGNED` | No | FK → `users.id` | Customer who placed the order |
| `farmer_id` | `BIGINT UNSIGNED` | No | FK → `users.id` | Farmer who receives the order |
| `status` | `VARCHAR(40)` | No | | Order-level workflow status |
| `quoted_total_amount` | `DECIMAL(12,2)` | No | | Sum of item quoted totals at submission |
| `final_total_amount` | `DECIMAL(12,2)` | Yes | `NULL` | Sum of final prices for non-cancelled items after all remaining prices are resolved |
| `customer_note` | `VARCHAR(500)` | Yes | `NULL` | Optional note from customer |
| `accepted_at` | `DATETIME(6)` | Yes | `NULL` | Farmer acceptance time |
| `rejected_at` | `DATETIME(6)` | Yes | `NULL` | Farmer rejection time |
| `completed_at` | `DATETIME(6)` | Yes | `NULL` | Completion time |
| `created_at` | `DATETIME(6)` | No | | Order submission time |
| `updated_at` | `DATETIME(6)` | No | | Last update time |

**Order statuses**

- `PENDING_FARMER_REVIEW`: created and awaiting farmer review.
- `AWAITING_CUSTOMER_CONFIRMATION`: at least one item has a proposed price awaiting the customer's decision.
- `ACCEPTED`: farmer accepted the order. Individual items may later be cancelled by the farmer.
- `REJECTED`: farmer rejected the whole order.
- `CANCELLED`: the whole order was cancelled before acceptance, or all its items were cancelled.
- `COMPLETED`: all non-cancelled accepted items were completed.

Do not add a separate `PARTIALLY_CANCELLED` order status. Partial cancellation is represented by the item statuses; the order remains `ACCEPTED` while at least one accepted item remains active.

**Rules and constraints**

- `customer_id` must reference a user with role `CUSTOMER`; `farmer_id` must reference a user with role `FARMER`. Enforce roles in the service layer.
- `customer_id` and `farmer_id` must not be the same user.
- Every order must contain at least one `order_items` row. This cross-table rule is enforced by the order-creation service transaction.
- Every item in an order must belong to the farmer in `orders.farmer_id`. Enforce this in the service layer when creating the order; ordinary foreign keys alone do not enforce this cross-table ownership rule.
- `quoted_total_amount` is calculated by the backend, never trusted from the client.
- `final_total_amount` remains `NULL` while any non-cancelled item still awaits a price decision. Recalculate it when item prices are resolved or items are cancelled.
- A farmer may accept only after all remaining items have resolved prices and stock is available for every remaining item.

**Indexes**

- `ix_orders_customer_created (customer_id, created_at)` for customer order history.
- `ix_orders_farmer_status_created (farmer_id, status, created_at)` for farmer order queues.
- `ix_orders_status_created (status, created_at)` only if operational queries need it.

### 4.8 `order_items`

Stores each requested product line. This table enables multi-product orders, item-level price negotiation, and item-level cancellation without losing the rest of the order.

| Column | MySQL type | Null? | Key/default | Description |
|---|---|---:|---|---|
| `id` | `BIGINT UNSIGNED` | No | PK, auto increment | Order-item ID |
| `order_id` | `BIGINT UNSIGNED` | No | FK → `orders.id` | Parent order |
| `product_id` | `BIGINT UNSIGNED` | No | FK → `products.id` | Referenced listing |
| `product_name_snapshot` | `VARCHAR(160)` | No | | Product name at order time |
| `quantity_kg` | `DECIMAL(10,3)` | No | | Requested quantity in kg |
| `unit` | `VARCHAR(10)` | No | `kg` | Unit snapshot; fixed to kg in v1 |
| `quoted_unit_price` | `DECIMAL(10,2)` | No | | Listing price per kg when the customer submitted the order |
| `proposed_unit_price` | `DECIMAL(10,2)` | Yes | `NULL` | Farmer's proposed revised price per kg |
| `final_unit_price` | `DECIMAL(10,2)` | Yes | | Agreed price per kg; initially equals quoted price unless a proposal is pending |
| `line_total` | `DECIMAL(12,2)` | Yes | | Backend-calculated `quantity_kg × final_unit_price`; null while price is unresolved |
| `status` | `VARCHAR(40)` | No | | Item-level workflow status |
| `cancelled_by_user_id` | `BIGINT UNSIGNED` | Yes | FK → `users.id` | Farmer/customer who cancelled the item |
| `cancellation_reason` | `VARCHAR(500)` | Yes | `NULL` | Optional reason |
| `cancelled_at` | `DATETIME(6)` | Yes | `NULL` | Cancellation time |
| `stock_restored_at` | `DATETIME(6)` | Yes | `NULL` | Set in the same transaction as stock restoration; prevents duplicate restoration |
| `created_at` | `DATETIME(6)` | No | | Item creation time |
| `updated_at` | `DATETIME(6)` | No | | Last update time |

**Item statuses**

- `PENDING`: awaiting farmer review; quoted price is currently applicable.
- `AWAITING_PRICE_CONFIRMATION`: farmer proposed a different price; customer decision is pending.
- `PRICE_CONFIRMED`: customer confirmed a proposed price; awaiting farmer's whole-order decision.
- `ACCEPTED`: item is accepted and its stock has been deducted.
- `REJECTED`: item/order was rejected by the farmer before acceptance (normally whole-order rejection updates all unresolved items).
- `CANCELLED_BY_CUSTOMER`: customer cancelled before farmer acceptance, or declined the proposed price.
- `CANCELLED_BY_FARMER`: farmer cancelled the item after order acceptance; stock is restored.
- `COMPLETED`: item has been fulfilled.

**Price lifecycle**

1. At order creation, copy the product name, unit, and current listing price into the order item. Set `quoted_unit_price` and initially set `final_unit_price` to the quoted price. Calculate `line_total` on the backend.
2. If the farmer proposes a new price, set `proposed_unit_price`, set `final_unit_price` and `line_total` to `NULL`, and change status to `AWAITING_PRICE_CONFIRMATION`.
3. If the customer confirms, set `final_unit_price = proposed_unit_price`, calculate `line_total`, and set status to `PRICE_CONFIRMED`.
4. If the customer declines, set status to `CANCELLED_BY_CUSTOMER`; do not deduct stock for that item.
5. The farmer may accept the whole order only when every non-cancelled item has a resolved final price and every remaining item's stock is available.

**Cancellation and inventory lifecycle**

- Before acceptance, the customer may cancel an item. No stock is restored because pending orders did not reserve or deduct stock.
- After acceptance, customer cancellation is forbidden.
- After acceptance, the owning farmer may cancel an item in `ACCEPTED` status. In one database transaction, lock the product row, verify the item has not already been cancelled/restored, add `quantity_kg` back to `products.available_quantity_kg`, set the item to `CANCELLED_BY_FARMER`, and set `cancelled_at`, `cancelled_by_user_id`, and `stock_restored_at`.
- The status change and stock increment must commit together. If either fails, roll back both.
- A retry must not restore stock twice. The service checks item status and `stock_restored_at` while holding the relevant row locks.
- Farmer cancellation is not allowed after the item is `COMPLETED` or already cancelled.
- If all items become cancelled, update the order to `CANCELLED`. If at least one accepted item remains, the order remains `ACCEPTED`. When all non-cancelled accepted items are completed, update the order to `COMPLETED`.

**Indexes and constraints**

- Unique: `uq_order_items_order_product (order_id, product_id)` so a product appears once per farmer-specific order; combine duplicate cart lines before creating the order.
- Supporting: `ix_order_items_product (product_id)` for product history.
- Supporting: `ix_order_items_order_status (order_id, status)` for order summaries and state checks.
- `quantity_kg > 0`; `quoted_unit_price > 0`; proposed/final prices, when present, must be greater than zero.
- `unit = 'kg'` in v1.
- `line_total` is calculated by the backend using decimal arithmetic and rounding to two currency decimal places.
- `cancelled_by_user_id`, `cancelled_at`, and cancellation status must be kept consistent by the service layer.

## 5. Relationship summary and cardinality

| Parent | Child | Relationship | Rule |
|---|---|---|---|
| `users` | `email_verification_tokens` | 1 to many | A user may request multiple tokens over time |
| `users` | `farmer_profiles` | 1 to 0-or-1 | Only farmer users have a profile |
| `users` | `products` | 1 to many | A farmer owns many products |
| `categories` | `products` | 1 to many | Each product has one category |
| `products` | `product_images` | 1 to many | A product may have multiple images |
| `users` (customer) | `orders` | 1 to many | A customer can place many orders |
| `users` (farmer) | `orders` | 1 to many | A farmer can receive many orders |
| `orders` | `order_items` | 1 to many | Each order has one or more items |
| `products` | `order_items` | 1 to many | A product may appear in many historical orders |
| `users` | `order_items` | 1 to many, optional | A user may be recorded as the actor who cancelled an item |

## 6. Foreign-key deletion policy

Use `ON DELETE RESTRICT` for business/history relationships by default. Do not cascade-delete users, products, orders, or order items in a way that destroys transaction history.

- Deactivate users using `is_active = FALSE` rather than deleting them.
- Deactivate products using `is_active = FALSE` rather than deleting products referenced by orders.
- Deactivate categories rather than deleting categories used by products.
- Verification-token records may be deleted as part of retention cleanup after they are expired/used, but never delete the user as a side effect.
- Product image metadata may be removed when a farmer removes an image, provided storage cleanup is handled safely and the image is not required by another retained reference.

## 7. Transaction and concurrency requirements

### 7.1 Farmer accepts an order

The service must perform these steps in one transaction:

1. Lock the order row and verify it is still `PENDING_FARMER_REVIEW` (or the permitted pre-acceptance state).
2. Load all non-cancelled order items.
3. Verify all remaining prices are resolved.
4. Lock the referenced product rows in a consistent order (for example, ascending product ID) using `SELECT ... FOR UPDATE`.
5. Verify each product is active, available, and has enough `available_quantity_kg`.
6. Deduct every item's quantity from the corresponding product stock.
7. Mark all remaining items `ACCEPTED`, set the order to `ACCEPTED`, calculate `final_total_amount`, and set `accepted_at`.
8. Commit. If any item fails validation, roll back the entire transaction; do not partially deduct stock.

### 7.2 Farmer cancels an accepted item

The service must perform these steps in one transaction:

1. Lock the order and item rows.
2. Verify the authenticated user is the order's farmer and the item belongs to the order.
3. Verify the order is accepted and the item status is `ACCEPTED` (not completed or already cancelled).
4. Lock the product row.
5. Increase product stock by the item's `quantity_kg` exactly once.
6. Set item status to `CANCELLED_BY_FARMER`, record actor/reason/time, and set `stock_restored_at`.
7. Recalculate order totals/status and commit.

### 7.3 Customer cancels an item before acceptance

The service locks the order and item, verifies the authenticated user is the customer and the order has not been accepted, then sets `CANCELLED_BY_CUSTOMER`. No stock change is made.

### 7.4 Create orders from a multi-farmer cart

The backend groups cart lines by farmer and creates one order per farmer. Validate every product's owner and current price while creating each group. Use a transaction for the complete cart submission so the customer does not receive a misleading partial result. If the implementation later chooses independent per-farmer commits, that must be an explicit API/product decision and tested accordingly.

## 8. Indexing strategy

Indexes listed under each table are the initial expected indexes, not a direction to add every possible index blindly. Before production, inspect real query patterns with `EXPLAIN` and remove redundant indexes. Every foreign key should have a supporting index; MySQL may create one automatically if needed, but explicitly named indexes make the schema easier to maintain.

Avoid indexing long text fields such as descriptions. Use pagination for product and order lists. If product search later requires full-text or geospatial search, evaluate that separately rather than prematurely adding specialized infrastructure.

## 9. Data types and precision notes

- `DECIMAL(10,2)` stores INR per kg, allowing up to eight digits before the decimal point and two after it.
- `DECIMAL(10,3)` stores kg quantities to gram precision (0.001 kg).
- `DECIMAL(12,2)` stores order totals.
- Phone numbers and PIN codes are strings, not numeric values; they can contain a leading zero or `+`.
- Use `DATETIME(6)` with an application convention of UTC. MySQL `DATETIME` does not store timezone information by itself.
- Do not use floating-point types for price, quantity, or totals.

## 10. Implementation notes and migration order

Create tables in this order to satisfy foreign-key dependencies:

1. `users`
2. `email_verification_tokens`
3. `farmer_profiles`
4. `categories`
5. `products`
6. `product_images`
7. `orders`
8. `order_items`

Recommended implementation sequence:

1. Create the MySQL database and configure the connection through environment variables.
2. Add SQLAlchemy models that match this document.
3. Create versioned schema migrations (recommended: Alembic) rather than relying on `create_all()` as the long-term production migration strategy.
4. Add seed data for initial categories.
5. Add database-level constraint tests and service-level tests for role ownership, price transitions, order grouping, stock deduction, and stock restoration.
6. Verify transactional behaviour with concurrent acceptance/cancellation tests.

## 11. Decisions intentionally not assumed

The following details still need a product decision before the related feature is finalized:

- Whether phone numbers must be unique across accounts. They are mandatory but not unique in this baseline.
- Exact phone-number validation policy (country code and accepted formats).
- Maximum number and maximum file size of product images, and the selected storage provider.
- Whether an admin role and admin operations are included in v1.
- Whether customer password reset is included in v1.
- Whether a farmer can cancel an accepted item after fulfilment has started. This baseline allows cancellation only while the item status is `ACCEPTED`, not after `COMPLETED`.
- Whether the farmer must provide a cancellation reason. The database allows an optional reason for now.

These are application/product policy decisions; do not infer them from the presence of nullable database columns.

## 12. Initial category seed values

Suggested starting categories (the list can be edited later):

- Vegetables
- Fruits
- Grains
- Pulses
- Herbs

---

**Document note:** This is the proposed v1 relational design. Review it before creating the physical MySQL schema. Any change to the agreed business rules should be reflected in this document, the ER diagram, and the API/service tests together.
