

## Vault Kicks — Software Requirements Specification

### 1) Functional Requirements (FR)

#### 1.1 Identity, Access, and Account Management
- **FR-001 (RBAC):** The system shall implement role-based access control with at least two roles: `Customer` and `Admin`.
- **FR-002 (Registration):** The system shall allow new customers to create an account using email, password, full name, and mobile number.
- **FR-003 (Login/Logout):** The system shall allow authenticated users to log in and log out securely.
- **FR-004 (Profile Management):** Customers shall be able to update personal profile data (name, phone number, default shipping address).
- **FR-005 (Address Book):** Customers shall be able to store and manage multiple shipping addresses.
- **FR-006 (Admin Access Control):** The system shall restrict all administrative modules to authenticated admin accounts only.

#### 1.2 Product Catalog and Discovery
- **FR-010 (Catalog Listing):** The system shall display available sneaker products with thumbnail, title, price, and stock status.
- **FR-011 (Product Details):** The system shall show full product metadata (brand, model, size, colorway, condition, price, photos).
- **FR-012 (Search):** The system shall allow keyword-based product search.
- **FR-013 (Filter/Sort):** The system shall allow filtering by brand, size, price range, and availability; sorting by price/newness.
- **FR-014 (Size-Level Stock):** The system shall display stock availability per size variant.
- **FR-015 (Authenticity Badge Visibility):** Only products marked as verified by admin shall display the `Authentic Verified` indicator.
- **FR-016 (Brand Logo on All Pages):** The Vault Kicks logo shall be displayed on every page of the customer-facing and admin-facing web application for consistent branding.

#### 1.3 Cart, Checkout, and Overselling Protection
- **FR-020 (Cart Add/Update/Remove):** Customers shall be able to add, update quantity, and remove items from cart.
- **FR-021 (Price Computation):** The system shall compute **subtotal**, **shipping fee**, and **grand total** automatically. Shipping fee is determined by the **Geographic Shipping Policy** defined in **§1.9**. Grand total equals subtotal plus shipping fee. Promotional discount handling, when implemented under **FR-051**, is applied to the subtotal before shipping calculation.
- **FR-022 (Temporary Reservation):** During checkout, the system shall place a temporary reservation lock on selected size variants.
- **FR-023 (Reservation Timeout):** Reservation locks shall expire after a configurable timeout (e.g., 10 minutes) if payment is not completed.
- **FR-024 (Atomic Stock Validation):** Before order creation, the system shall perform atomic stock validation to prevent two users from purchasing the same last item simultaneously.
- **FR-025 (Reservation Release):** The system shall release reserved stock immediately when checkout is cancelled, timeout occurs, or mock payment fails.

#### 1.4 Mock Payment Processing (School-Project Safe)
- **FR-030 (Mock Gateway):** The system shall implement a Mock Payment Service that simulates a payment lifecycle without real financial API integration.
- **FR-031 (Payment States):** Mock payment shall support at least `PENDING`, `SUCCESS`, and `FAILED` statuses.
- **FR-032 (Payment Trigger Rules):**  
  - On `SUCCESS`: create/confirm order and start fulfillment workflow.  
  - On `FAILED`: keep order unconfirmed or cancelled and release reservation.  
  - On `PENDING`: keep reservation until timeout policy applies.
- **FR-033 (Manual/Automated Simulation):** Admin or test flow shall be able to force mock outcomes (`SUCCESS`/`FAILED`) for demonstration/testing.
- **FR-034 (Receipt Generation):** On successful mock payment, the system shall generate an order confirmation record/receipt.

#### 1.5 Order Management and Fulfillment
- **FR-040 (Order History):** Customers shall be able to view their full order history.
- **FR-041 (Order Status Tracking):** The system shall expose order statuses: `Pending Payment`, `Paid`, `Packed`, `Shipped`, `Delivered`, `Cancelled`.
- **FR-042 (Cancellation Rule):** Customers shall be able to cancel orders only before shipment.
- **FR-043 (Shipping Metadata):** Admin shall be able to encode courier and tracking number once dispatched.
- **FR-044 (Audit Trail):** All order state transitions shall be logged with timestamp and actor (system/admin/customer).

#### 1.6 Admin Inventory and Authenticity Verification
- **FR-050 (Inventory CRUD):** Admin shall create, update, archive, and restock products and size variants.
- **FR-051 (Pricing Control):** Admin shall set and update product pricing and promotional discounts.
- **FR-052 (Stock Visibility Control):** Sold-out variants shall be automatically marked unavailable in customer views.
- **FR-053 (Authenticity Verification Dashboard):** Admin shall have a dedicated verification dashboard listing products pending authenticity review.
- **FR-054 (Verification Action):** Admin shall be able to mark sneakers as `Authentic Verified` or `Rejected`.
- **FR-055 (Listing Restriction):** Only `Authentic Verified` products shall be purchasable in the catalog.

#### 1.7 Email Notification Service (Spring Mail Exploration)
- **FR-060 (Service Integration):** The backend shall integrate an Email Notification Service using Spring Boot Starter Mail.
- **FR-061 (Registration Email):** The system shall send a welcome/registration-success email after successful account creation.
- **FR-062 (Order Confirmation Email):** The system shall send order confirmation email after mock payment returns `SUCCESS`. The email shall include itemized lines, **subtotal**, **shipping fee**, **grand total**, ship-to address snapshot, and a delivery expectation statement consistent with the active **Geographic Shipping Policy (§1.9)** — for the current scope, same-day delivery within the free-shipping cities.
- **FR-063 (Shipping Update Email):** The system shall send status update email when admin marks an order as `Shipped`.
- **FR-064 (Template-Based Messages):** Email content shall use reusable templates with placeholders (name, order ID, status, tracking number).
- **FR-065 (Failure Handling):** Email send failures shall be logged and retried asynchronously without blocking checkout/order workflows.

#### 1.8 Customer Support
- **FR-070 (Issue Reporting):** Customers shall be able to submit support tickets for system/order issues.
- **FR-071 (Return/Refund Request):** Customers shall be able to request return/refund with reason and supporting details, subject to admin review.

#### 1.9 Geographic Shipping Policy (FR-080–FR-083)

**Scope statement.** Vault Kicks is a capstone academic project with intentionally limited geographic operating scope. Real-world shipping logistics — multi-courier integration, zone-based rate cards, weight and dimensional pricing, international customs, address validation against postal databases — are out of scope. The simplified geographic policy below models the local fulfillment footprint of a single-operator Cebu-based business and is sufficient to demonstrate the cart-to-order pricing flow (FR-021), the order confirmation receipt (FR-034), and the regional constraint on customer-facing operations.

| ID | Requirement |
|----|-------------|
| **FR-080** | The system shall apply a **zero shipping fee** to orders whose ship-to city is one of: **Cebu City, Mandaue City, Lapu-Lapu City, Talisay City, Minglanilla, Consolacion** (the **free-shipping cities**). City matching shall be case-insensitive and trim leading/trailing whitespace. |
| **FR-081** | The system shall apply a **flat shipping fee of ₱100** to orders shipping to any other location **within Cebu Province**. Province matching shall be case-insensitive against the value `Cebu`. |
| **FR-082** | The system shall apply a **zero shipping fee** to any order whose **subtotal is ₱5,000.00 or higher**, overriding FR-081 (FR-080 cities remain ₱0 regardless of subtotal). |
| **FR-083** | The system shall **reject checkout** with error code `UNSUPPORTED_SHIPPING_REGION` (HTTP 400) for any order whose ship-to province is not Cebu. The capstone scope is explicitly limited to Cebu Province; full national/international shipping logic is intentionally out of scope.

---

### 2) Non-Functional Requirements (NFR)

#### 2.1 Performance
- **NFR-PER-001:** Product and catalog pages should respond within 3 seconds under normal load on free-tier infrastructure.
- **NFR-PER-002:** Checkout and mock payment status transition should complete within 5 seconds for 95% of requests.
- **NFR-PER-003:** Reservation and stock deduction operations shall use transactional consistency to maintain correctness under concurrent access.

#### 2.2 Availability and Reliability (Free-Tier Aware)
- **NFR-AVL-001:** Target uptime shall be best-effort on free hosting, with graceful degradation during provider sleep/cold start windows.
- **NFR-AVL-002:** The system shall recover from process restarts without losing confirmed orders or inventory integrity.
- **NFR-AVL-003:** Idempotent order processing shall prevent duplicate order creation on retries/timeouts.

#### 2.3 Resource Optimization (Free-Tier Optimization Focus)
- **NFR-RES-001 (Memory Budget):** Backend runtime configuration shall operate within free-tier RAM constraints (e.g., 512MB class instances) without OOM during normal use.
- **NFR-RES-002 (CPU Budget):** The application shall avoid CPU-intensive synchronous workloads in request paths.
- **NFR-RES-003 (Cold Start Readiness):** Startup path shall be optimized to reduce cold-start latency (minimal eager initialization, lightweight dependencies).
- **NFR-RES-004 (Background Tasks):** Non-critical tasks (email retries, report generation) shall run asynchronously to preserve API responsiveness.
- **NFR-RES-005 (Connection Efficiency):** Database and mail connections shall use pooled/reused resources with conservative pool sizing for free-tier limits.
- **NFR-RES-006 (Observability Lite):** Logging and metrics shall be sufficient for debugging but capped/rotated to avoid storage overuse.

#### 2.4 Security
- **NFR-SEC-001:** Passwords shall be hashed using a strong one-way algorithm (e.g., BCrypt).
- **NFR-SEC-002:** All authenticated endpoints shall enforce authorization by role.
- **NFR-SEC-003:** Data in transit shall use HTTPS in deployment.
- **NFR-SEC-004:** Administrative actions (verification, stock edits, order status updates) shall be auditable.

#### 2.5 Usability
- **NFR-USE-001:** A first-time user shall be able to complete checkout in five steps or fewer.
- **NFR-USE-002:** The UI shall be responsive and mobile-friendly across common screen sizes.
- **NFR-USE-003:** Product authenticity and stock status shall be clearly visible before checkout.

#### 2.6 Maintainability and Extensibility
- **NFR-MNT-001:** Backend modules shall be separated by concern (auth, catalog, checkout, payment mock, notification, admin).
- **NFR-MNT-002:** Payment provider abstraction shall allow replacement of mock payment with real gateway in future iterations.
- **NFR-MNT-003:** Email templates and notification triggers shall be configurable without full system redesign.

#### 2.7 Data Integrity and Backup
- **NFR-DAT-001:** Inventory and order transactions shall be ACID-compliant for stock-critical operations.
- **NFR-DAT-002:** The system shall store immutable transaction logs for payment simulation and order state changes.
- **NFR-DAT-003:** Scheduled backups shall be configured according to free-tier storage limits and retention policy.

---

### 3) Key Assumptions and Scope Notes
- **ASSUMP-001:** Payment is strictly simulated (mock), no real GCash/card/bank processing in this phase.
- **ASSUMP-002:** Authenticity decision remains human-admin controlled; no AI image verification in current scope.
- **ASSUMP-003:** Free-tier hosting constraints are a hard design boundary for architecture and performance targets.

---
## Use Cases and Sequence Flows (Vault Kicks)

### 4) Primary Actors
- **Customer**: browses catalog, checks out, pays via mock payment, tracks orders.
- **Admin**: verifies authenticity, manages inventory, updates shipment status.
- **System Services**: Mock Payment Service, Email Notification Service, Inventory Reservation Service.

---

### 5) Detailed Use Cases

### UC-01 Customer Registration with Email Notification
- **Goal:** Customer creates account and receives confirmation email.
- **Primary Actor:** Customer
- **Preconditions:** Customer is not logged in.
- **Trigger:** Customer submits registration form.
- **Main Flow:**
  1. Customer enters account details.
  2. System validates fields and uniqueness of email.
  3. System creates customer account.
  4. System sends registration-success email.
  5. System returns successful registration message.
- **Alternative Flows:**
  - **A1:** Email already exists -> system rejects registration and prompts login/reset.
  - **A2:** Email sending fails -> registration still succeeds; email is queued for retry.
- **Postconditions:** Account is active; audit log created.

---

### UC-02 Admin Authenticity Verification Before Listing
- **Goal:** Ensure only verified products are purchasable.
- **Primary Actor:** Admin
- **Preconditions:** Admin is authenticated; product is in `Pending Verification`.
- **Trigger:** Admin opens verification dashboard.
- **Main Flow:**
  1. Admin reviews product details and evidence.
  2. Admin marks item as `Authentic Verified` or `Rejected`.
  3. System updates product verification state.
  4. If verified, system allows item to appear as purchasable in catalog.
- **Alternative Flows:**
  - **A1:** Admin lacks permission -> access denied.
- **Postconditions:** Verification decision stored with timestamp and admin ID.

---

### UC-03 Checkout with Temporary Reservation and Mock Payment
- **Goal:** Prevent overselling while simulating payment.
- **Primary Actor:** Customer
- **Preconditions:** Customer is logged in; cart has valid items.
- **Trigger:** Customer clicks `Proceed to Checkout`.
- **Main Flow:**
  1. System validates stock for each cart line.
  2. System places temporary reservation per size variant.
  3. System creates order in `Pending Payment`.
  4. System initiates mock payment (`PENDING`).
  5. Mock Payment Service returns `SUCCESS` or `FAILED`.
  6. If `SUCCESS`, system confirms order and deducts stock permanently.
  7. System generates order confirmation record.
  8. System sends order confirmation email.
- **Alternative Flows:**
  - **A1 (Out of Stock):** Reservation fails -> checkout blocked with message.
  - **A2 (Payment Failed):** Order marked failed/cancelled; reservation released.
  - **A3 (Payment Pending Timeout):** Reservation expires after timeout; order auto-cancelled.
- **Postconditions:**  
  - Success path: order is `Paid`; stock committed.  
  - Fail path: no committed stock deduction.

---

### UC-04 Admin Marks Order as Shipped with Email Update
- **Goal:** Notify customer when shipping starts.
- **Primary Actor:** Admin
- **Preconditions:** Order is `Paid` or `Packed`.
- **Trigger:** Admin updates order status to `Shipped`.
- **Main Flow:**
  1. Admin enters courier and tracking number.
  2. System updates order status to `Shipped`.
  3. System logs status transition.
  4. System sends shipment update email to customer.
- **Alternative Flows:**
  - **A1:** Email fails -> status update remains valid; email queued for retry.
- **Postconditions:** Customer sees updated tracking details.

---

### UC-05 Customer Cancels Before Shipment
- **Goal:** Allow controlled order cancellation.
- **Primary Actor:** Customer
- **Preconditions:** Order is not yet `Shipped`.
- **Trigger:** Customer selects `Cancel Order`.
- **Main Flow:**
  1. System checks order status eligibility.
  2. System cancels order.
  3. System restores/resets inventory if needed.
  4. System logs cancellation event.
- **Alternative Flows:**
  - **A1:** If already `Shipped`, cancellation is denied.
- **Postconditions:** Order state is `Cancelled` and inventory integrity is preserved.

---

## 6) Sequence Flows (Textual)

### SF-01 Checkout + Reservation + Mock Payment + Confirmation Email
1. **Customer -> Web App:** Submit checkout request  
2. **Web App -> Reservation Service:** Reserve size-variant stock (TTL = configurable, e.g., 10 min)  
3. **Reservation Service -> DB:** Create reservation lock (atomic)  
4. **Web App -> Order Service:** Create order (`Pending Payment`)  
5. **Order Service -> Mock Payment Service:** Start payment simulation  
6. **Mock Payment Service -> Order Service:** Return status (`SUCCESS`/`FAILED`/`PENDING`)  
7. **[If SUCCESS] Order Service -> DB:** Commit order as `Paid`, finalize stock deduction  
8. **[If SUCCESS] Order Service -> Email Service:** Send order confirmation  
9. **[If FAILED/TIMEOUT] Order Service -> Reservation Service:** Release reservation  
10. **Order Service -> Customer:** Return final checkout result  

---

### SF-02 Admin Shipment Update + Notification
1. **Admin -> Admin Portal:** Set status to `Shipped` with tracking info  
2. **Admin Portal -> Order Service:** Submit status update  
3. **Order Service -> DB:** Persist new status + audit log  
4. **Order Service -> Email Service:** Send shipped-notification email  
5. **Order Service -> Admin Portal:** Confirm successful update  
6. **Customer -> Web App:** View updated status and tracking details  

---

### SF-03 Authenticity Verification Workflow
1. **Admin -> Verification Dashboard:** Open pending products  
2. **Dashboard -> Catalog Service:** Fetch `Pending Verification` items  
3. **Admin -> Dashboard:** Select `Verify` or `Reject`  
4. **Dashboard -> Catalog Service:** Submit decision  
5. **Catalog Service -> DB:** Save decision + actor + timestamp  
6. **Catalog Service -> Customer Catalog:** Expose product as purchasable only if verified  

---

## 7) Business Rules (for defense clarity)
- **BR-01:** Unverified products cannot be purchased.
- **BR-02:** Reservation is required before payment simulation.
- **BR-03:** Reservation expiry auto-releases stock.
- **BR-04:** Only successful mock payments can transition order to `Paid`.
- **BR-05:** Customer cancellation is allowed only before `Shipped`.
- **BR-06:** Email failures must not roll back successful business transactions.

---

## Data Dictionary + ERD-Ready Entity List (Vault Kicks)

### 8) Core Entities

### 8.1 `users`
- **Purpose:** Stores customer and admin accounts (RBAC).
- **Fields:**
  - `id` (PK, UUID)
  - `email` (unique, not null)
  - `password_hash` (not null)
  - `role` (enum: `CUSTOMER`, `ADMIN`)
  - `first_name` (not null)
  - `last_name` (not null)
  - `phone_number` (nullable)
  - `is_active` (boolean, default true)
  - `created_at` (timestamp)
  - `updated_at` (timestamp)
- **Rules:**
  - Unique email per user.
  - Admin-only actions require `role=ADMIN`.

### 8.2 `shipping_addresses`
- **Purpose:** Multiple addresses per customer.
- **Fields:**
  - `id` (PK, UUID)
  - `user_id` (FK -> `users.id`, not null)
  - `recipient_name` (not null)
  - `phone_number` (not null)
  - `line1` (not null)
  - `line2` (nullable)
  - `city` (not null)
  - `province` (not null)
  - `postal_code` (not null)
  - `country` (default `PH`)
  - `is_default` (boolean, default false)
  - `created_at`, `updated_at`
- **Rules:**
  - At most one default address per user.

### 8.3 `products`
- **Purpose:** Sneaker master record.
- **Fields:**
  - `id` (PK, UUID)
  - `sku` (unique, not null)
  - `brand` (not null)
  - `model` (not null)
  - `colorway` (nullable)
  - `condition` (enum: `NEW`, `USED_LIKE_NEW`, `USED_GOOD`)
  - `description` (text)
  - `base_price` (decimal(10,2), not null)
  - `verification_status` (enum: `PENDING`, `AUTHENTIC_VERIFIED`, `REJECTED`)
  - `is_active` (boolean, default true)
  - `created_at`, `updated_at`
- **Rules:**
  - Only `AUTHENTIC_VERIFIED` products are purchasable.

### 8.4 `product_images`
- **Purpose:** Product media gallery.
- **Fields:**
  - `id` (PK, UUID)
  - `product_id` (FK -> `products.id`, not null)
  - `image_url` (not null)
  - `sort_order` (int, default 0)
  - `created_at`
- **Rules:**
  - One product can have many images.

### 8.5 `size_variants`
- **Purpose:** Size-level stock and pricing.
- **Fields:**
  - `id` (PK, UUID)
  - `product_id` (FK -> `products.id`, not null)
  - `size_label` (varchar, not null)  // e.g., US 9
  - `stock_on_hand` (int, not null, >=0)
  - `price_override` (decimal(10,2), nullable)
  - `is_available` (boolean, default true)
  - `created_at`, `updated_at`
- **Rules:**
  - Unique (`product_id`, `size_label`).
  - Stock cannot become negative.

### 8.6 `authenticity_reviews`
- **Purpose:** Admin verification trail.
- **Fields:**
  - `id` (PK, UUID)
  - `product_id` (FK -> `products.id`, not null)
  - `reviewed_by` (FK -> `users.id`, admin, not null)
  - `decision` (enum: `AUTHENTIC_VERIFIED`, `REJECTED`)
  - `notes` (text, nullable)
  - `reviewed_at` (timestamp, not null)
- **Rules:**
  - Keep historical reviews for audit.

### 8.7 `carts`
- **Purpose:** Active customer cart.
- **Fields:**
  - `id` (PK, UUID)
  - `user_id` (FK -> `users.id`, unique, not null)
  - `created_at`, `updated_at`

### 8.8 `cart_items`
- **Purpose:** Cart line items.
- **Fields:**
  - `id` (PK, UUID)
  - `cart_id` (FK -> `carts.id`, not null)
  - `size_variant_id` (FK -> `size_variants.id`, not null)
  - `quantity` (int, not null, default 1)
  - `unit_price_snapshot` (decimal(10,2), not null)
  - `created_at`, `updated_at`
- **Rules:**
  - Unique (`cart_id`, `size_variant_id`).
  - Quantity must be positive.

### 8.9 `inventory_reservations`
- **Purpose:** Temporary lock to prevent overselling.
- **Fields:**
  - `id` (PK, UUID)
  - `size_variant_id` (FK -> `size_variants.id`, not null)
  - `user_id` (FK -> `users.id`, not null)
  - `order_id` (FK -> `orders.id`, nullable until created)
  - `reserved_qty` (int, not null)
  - `status` (enum: `ACTIVE`, `RELEASED`, `CONSUMED`, `EXPIRED`)
  - `expires_at` (timestamp, not null)
  - `created_at`, `updated_at`
- **Rules:**
  - Active reservation must have future `expires_at`.
  - Reservation updates must be transactional.

### 8.10 `orders`
- **Purpose:** Customer purchase header.
- **Fields:**
  - `id` (PK, UUID)
  - `order_number` (unique, not null)
  - `user_id` (FK -> `users.id`, not null)
  - `shipping_address_id` (FK -> `shipping_addresses.id`, not null)
  - `status` (enum: `PENDING_PAYMENT`, `PAID`, `PACKED`, `SHIPPED`, `DELIVERED`, `CANCELLED`)
  - `subtotal_amount` (decimal(10,2), not null)
  - `shipping_fee` (decimal(10,2), not null)
  - `discount_amount` (decimal(10,2), default 0)
  - `total_amount` (decimal(10,2), not null)
  - `payment_status` (enum: `PENDING`, `SUCCESS`, `FAILED`)
  - `created_at`, `updated_at`
- **Rules:**
  - `PAID` requires payment status `SUCCESS`.
  - Cancel allowed only before `SHIPPED`.

### 8.11 `order_items`
- **Purpose:** Immutable purchased lines.
- **Fields:**
  - `id` (PK, UUID)
  - `order_id` (FK -> `orders.id`, not null)
  - `product_id` (FK -> `products.id`, not null)
  - `size_variant_id` (FK -> `size_variants.id`, not null)
  - `quantity` (int, not null)
  - `unit_price` (decimal(10,2), not null)
  - `line_total` (decimal(10,2), not null)
  - `created_at`
- **Rules:**
  - Snapshot pricing preserved even if catalog price changes later.

### 8.12 `payment_transactions`
- **Purpose:** Mock payment lifecycle log.
- **Fields:**
  - `id` (PK, UUID)
  - `order_id` (FK -> `orders.id`, not null)
  - `provider` (varchar, default `MOCK`)
  - `mock_reference` (unique, not null)
  - `status` (enum: `PENDING`, `SUCCESS`, `FAILED`)
  - `amount` (decimal(10,2), not null)
  - `requested_at` (timestamp, not null)
  - `resolved_at` (timestamp, nullable)
  - `failure_reason` (varchar, nullable)
  - `created_at`, `updated_at`
- **Rules:**
  - One latest terminal status per transaction (`SUCCESS`/`FAILED`).

### 8.13 `shipments`
- **Purpose:** Shipment fulfillment details.
- **Fields:**
  - `id` (PK, UUID)
  - `order_id` (FK -> `orders.id`, unique, not null)
  - `courier_name` (varchar, nullable until shipped)
  - `tracking_number` (varchar, nullable until shipped)
  - `shipped_at` (timestamp, nullable)
  - `delivered_at` (timestamp, nullable)
  - `created_at`, `updated_at`

### 8.14 `notification_logs`
- **Purpose:** Email notification tracking.
- **Fields:**
  - `id` (PK, UUID)
  - `user_id` (FK -> `users.id`, not null)
  - `order_id` (FK -> `orders.id`, nullable)
  - `channel` (enum: `EMAIL`)
  - `template_code` (enum: `WELCOME`, `ORDER_CONFIRMATION`, `ORDER_SHIPPED`)
  - `recipient` (varchar, not null)
  - `subject` (varchar, not null)
  - `send_status` (enum: `PENDING`, `SENT`, `FAILED`, `RETRYING`)
  - `attempt_count` (int, default 0)
  - `last_error` (text, nullable)
  - `sent_at` (timestamp, nullable)
  - `created_at`, `updated_at`

### 8.15 `audit_logs`
- **Purpose:** Traceability for critical actions.
- **Fields:**
  - `id` (PK, UUID)
  - `actor_user_id` (FK -> `users.id`, nullable for system events)
  - `action` (varchar, not null) // e.g., `VERIFY_PRODUCT`, `UPDATE_ORDER_STATUS`
  - `entity_type` (varchar, not null)
  - `entity_id` (UUID, not null)
  - `before_state` (json, nullable)
  - `after_state` (json, nullable)
  - `created_at` (timestamp, not null)

---

## 9) Relationship Map (ERD-ready)

- `users` 1---* `shipping_addresses`
- `users` 1---1 `carts`
- `carts` 1---* `cart_items`
- `products` 1---* `product_images`
- `products` 1---* `size_variants`
- `products` 1---* `authenticity_reviews`
- `users` 1---* `authenticity_reviews` (admin reviewer)
- `users` 1---* `orders`
- `orders` 1---* `order_items`
- `orders` 1---* `payment_transactions`
- `orders` 1---1 `shipments`
- `size_variants` 1---* `inventory_reservations`
- `users` 1---* `inventory_reservations`
- `users` 1---* `notification_logs`
- `orders` 1---* `notification_logs`
- `users` 1---* `audit_logs` (actor)

---

## 10) Integrity Constraints (important for panel defense)

- **IC-01 (Overselling Protection):**  
  `stock_on_hand >= committed_qty + active_reserved_qty` must always hold.
- **IC-02 (Reservation TTL):**  
  `inventory_reservations.status=ACTIVE` auto-switches to `EXPIRED` when `expires_at < now()`.
- **IC-03 (Purchase Eligibility):**  
  Order item insertion allowed only if product is `AUTHENTIC_VERIFIED`.
- **IC-04 (Payment-Order Consistency):**  
  `orders.status=PAID` only if corresponding payment transaction has terminal `SUCCESS`.
- **IC-05 (Cancellation Rule):**  
  Order cannot transition to `CANCELLED` once `status IN (SHIPPED, DELIVERED)`.
- **IC-06 (Idempotency):**  
  Repeated callback/update for same `mock_reference` must not duplicate state transitions.
- **IC-07 (Auditability):**  
  Admin verification, stock edits, and shipping updates must create `audit_logs`.

---

## 11) Suggested SQL Indexing (for performance on free-tier)

- `users(email)` unique index
- `products(verification_status, is_active)`
- `size_variants(product_id, size_label)` unique index
- `size_variants(product_id, stock_on_hand)`
- `orders(user_id, created_at desc)`
- `orders(status, created_at desc)`
- `payment_transactions(order_id, status)`
- `payment_transactions(mock_reference)` unique index
- `inventory_reservations(size_variant_id, status, expires_at)`
- `notification_logs(send_status, created_at)`

---

## 12) Optional Enum Definitions (implementation guidance)

- **UserRole:** `CUSTOMER`, `ADMIN`
- **VerificationStatus:** `PENDING`, `AUTHENTIC_VERIFIED`, `REJECTED`
- **OrderStatus:** `PENDING_PAYMENT`, `PAID`, `PACKED`, `SHIPPED`, `DELIVERED`, `CANCELLED`
- **PaymentStatus:** `PENDING`, `SUCCESS`, `FAILED`
- **ReservationStatus:** `ACTIVE`, `RELEASED`, `CONSUMED`, `EXPIRED`
- **NotificationStatus:** `PENDING`, `SENT`, `FAILED`, `RETRYING`

---





