# Vault Kicks — User Stories (Initial Sprints)

**Sources of truth:** `IEEE_SRS_VaultKicks_V1.md`, `Requirements.md`  
**Format:** As a [Role], I want to [Action], so that [Value].  
**Story points:** Fibonacci (1, 2, 3, 5, 8, 13).

---

## How to read this backlog

- **User Story ID** maps to **FR** identifiers for traceability to the SRS.
- **Acceptance Criteria (AC)** are written to be **specific and testable**.
- **Priority:** *High* = sprint-critical path; *Medium* = core MVP; *Low* = supporting or later polish within initial scope.

---

## Identity management — registration and RBAC

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-001** | **FR-001** | As a **Customer** or **Admin**, I want **the application to enforce `Customer` and `Admin` roles consistently**, so that **I only see and use features appropriate to my role (RBAC).** | **AC1:** Every account has exactly one role: `Customer` or `Admin`. **AC2:** API and UI routes for admin modules reject users whose role is not `Admin` (403 / equivalent). **AC3:** Customer routes remain accessible to `Customer`; admin-only data is never returned to `Customer` via mistaken endpoint. | 5 | High |
| **US-002** | **FR-002** | As a **Customer**, I want to **register with email, password, full name, and mobile number**, so that **I can create a Vault Kicks account.** | **AC1:** Registration succeeds when all required fields are valid and **email is unique** (duplicate email rejected with clear message). **AC2:** Password is never stored in plain text (hashed per NFR-SEC-001, e.g., BCrypt). **AC3:** New users are assigned role `Customer` by default. | 5 | High |
| **US-003** | **FR-003** | As an **authenticated user**, I want to **log in and log out securely**, so that **my session is protected and I can end it explicitly.** | **AC1:** Login accepts email + password and issues a secure session/token; invalid credentials are rejected without revealing which field failed. **AC2:** Logout invalidates the session/token so the same credentials cannot reuse the old session. **AC3:** Protected pages are inaccessible when not authenticated. | 5 | High |
| **US-004** | **FR-004** | As a **Customer**, I want to **update my profile (name, phone, default shipping address)**, so that **my orders and contact info stay current.** | **AC1:** Customer can read current profile fields. **AC2:** Valid updates persist and are visible on refresh. **AC3:** Validation errors (e.g., empty name) block save with user-visible messages. | 3 | Medium |
| **US-005** | **FR-005** | As a **Customer**, I want to **store and manage multiple shipping addresses**, so that **I can choose where orders ship.** | **AC1:** Customer can add, edit, and remove addresses (within business rules). **AC2:** At most **one** address may be marked default per user; setting default clears the previous default. **AC3:** Address fields match data dictionary constraints (line1, city, province, postal code, etc.). | 5 | Medium |
| **US-006** | **FR-006** | As an **Admin**, I want **all administrative modules restricted to authenticated admin accounts**, so that **customers cannot manage inventory or verification.** | **AC1:** Direct URL access to admin routes as `Customer` returns forbidden or redirects to login. **AC2:** Unauthenticated users cannot access any admin module. **AC3:** Admin navigation/APIs are hidden or disabled for non-admin sessions in the client. | 3 | High |

---

## Branding (stakeholder visibility)

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-007** | **FR-016** | As a **stakeholder**, I want the **Vault Kicks logo visible on every page** of the **customer and admin** web apps, so that **brand identity is consistent across the product.** | **AC1:** A shared layout (header/nav/shell) renders the logo on **all** customer routes (catalog, cart, checkout, account, orders, support). **AC2:** The same branding rule applies to **all** admin routes (inventory, verification, orders). **AC3:** Logo asset loads without broken image on desktop and mobile viewports (NFR-USE-002 alignment). | 3 | High |

---

## Guest / Unregistered User

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-037** | **FR-017** | As a **Guest (unregistered user)**, I want to **browse the sneaker catalog, view product details, and use search and filters without an account**, so that **I can explore Vault Kicks before committing to registration.** | **AC1:** All catalog pages, product detail pages, search, and filter/sort features are fully accessible without login. **AC2:** No login wall, redirect, or error appears when a guest navigates the catalog. **AC3:** Authenticity badge and stock indicators are visible to guests (read-only). | 3 | High |
| **US-038** | **FR-020a** | As a **Guest**, I want to **be prompted to create an account (or log in) when I try to add an item to the cart**, so that **I understand why I can't add items yet and have a clear path to continue.** | **AC1:** Clicking \"Add to Cart\" as a guest does NOT add the item and does NOT navigate away from the page. **AC2:** A modal or inline prompt appears with the message that an account is required and two CTAs: \"Create an Account\" and \"Log In\". **AC3:** After successful registration or login, the user is returned to the product/catalog page they were on — not the homepage. **AC4:** The prompt is dismissible so the guest can continue browsing without being forced to register. | 5 | High |

---

## Catalog and discovery

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-008** | **FR-010** | As a **Customer**, I want to **see a catalog of available sneakers with thumbnail, title, price, and stock status**, so that **I can quickly choose what to explore.** | **AC1:** Listing shows only products appropriate for customer view per FR-055 (verified purchasable where applicable). **AC2:** Each row/card shows thumbnail, title, price, and a clear in-stock / availability signal. **AC3:** Empty or error states are handled gracefully (message, not blank screen). | 5 | High |
| **US-009** | **FR-011** | As a **Customer**, I want to **open a product detail page with full metadata and photos**, so that **I can decide before adding to cart.** | **AC1:** Detail shows brand, model, colorway, condition, price, and image gallery. **AC2:** Size options reflect `size_variants` (FR-014 linkage in UI). **AC3:** Inactive or non-purchasable products cannot be added to cart (BR-01 / FR-055). | 5 | High |
| **US-010** | **FR-012** | As a **Customer**, I want to **search products by keyword**, so that **I can find sneakers faster.** | **AC1:** Search returns results matching title/brand/model (per implementation scope). **AC2:** No results shows an explicit empty state. **AC3:** Search works from the catalog view without full page errors on special characters (sanitized input). | 3 | Medium |
| **US-011** | **FR-013** | As a **Customer**, I want to **filter and sort** the catalog **by brand, size, price range, and availability**, and sort by **price or newness**, so that **I can narrow my choices.** | **AC1:** Each listed filter updates the result set consistently with backend query. **AC2:** Sort order toggles or selects apply to the current filter set. **AC3:** Filter/sort state is obvious to the user (labels, current selection). | 5 | Medium |
| **US-012** | **FR-014** | As a **Customer**, I want to **see stock availability per size variant**, so that **I know if my size is available before checkout.** | **AC1:** Each selectable size shows availability (and quantity policy per UX: in-stock / low / out). **AC2:** Out-of-stock sizes cannot be added to cart. **AC3:** Display aligns with `size_variants.stock_on_hand` and reservation rules (IC-01). | 5 | High |
| **US-013** | **FR-015** | As a **Customer**, I want to **see an `Authentic Verified` indicator only for admin-verified products**, so that **I trust the listing.** | **AC1:** Only `AUTHENTIC_VERIFIED` products show the badge. **AC2:** `PENDING` or `REJECTED` products do **not** show the badge. **AC3:** Badge copy matches SRS terminology (`Authentic Verified`). | 2 | Medium |

---

## Cart, checkout, inventory and reservation (atomic validation & TTL)

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-014** | **FR-020** | As a **Customer**, I want to **add, update quantity, and remove items in my cart**, so that **I can prepare for checkout.** | **AC1:** Cart persists per user and reflects line totals per line. **AC2:** Quantity updates validate positive integers and max available stock. **AC3:** Removing an item deletes the line and updates totals immediately. | 5 | High |
| **US-015** | **FR-021** | As a **Customer**, I want the system to **compute subtotal, shipping fee, and grand total automatically**, so that **I know the full cost before paying.** | **AC1:** Subtotal equals sum of line snapshots (unit × qty). **AC2:** Shipping fee rule is applied consistently and shown as a line. **AC3:** Grand total = subtotal + shipping − discounts (per FR-051 if applicable), displayed clearly. | 3 | High |
| **US-016** | **FR-022**, **FR-024** | As a **Customer**, I want **checkout to place a temporary reservation and validate stock atomically**, so that **two buyers cannot take the last pair at the same time.** | **AC1:** Starting checkout runs a **transactional** reservation that checks **available** stock after accounting for other **ACTIVE** reservations (IC-01). **AC2:** If two sessions race for the last unit, **only one** succeeds; the other receives an out-of-stock / cannot reserve message. **AC3:** Successful reservation creates `inventory_reservations` rows with status `ACTIVE` linked to the user (and order when created). | 13 | High |
| **US-017** | **FR-023** | As a **Customer**, I want **reservation locks to expire after a configurable timeout** if I do not pay, so that **stock returns to others fairly.** | **AC1:** Each active reservation has `expires_at` = now + TTL (configurable, e.g., 10 minutes). **AC2:** A scheduled job or equivalent marks expired reservations `EXPIRED` per IC-02. **AC3:** After expiry, the customer cannot complete payment on that hold without a new checkout flow. | 8 | High |
| **US-018** | **FR-025** | As a **Customer**, I want **reserved stock released when I cancel, time out, or payment fails**, so that **inventory is not stuck.** | **AC1:** User-initiated checkout cancel sets reservation to `RELEASED` and restores salable capacity per rules. **AC2:** Mock payment `FAILED` triggers release and aligns order to unconfirmed/cancelled per FR-032. **AC3:** Release is observable: same SKU becomes purchasable by another session after release (test with two browsers). | 8 | High |

---

## Mock payment (success / failure simulation)

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-019** | **FR-030**, **FR-031** | As a **Customer**, I want to **pay through a mock gateway** that supports **`PENDING`**, **`SUCCESS`**, and **`FAILED`**, so that **we can demonstrate checkout without real money.** | **AC1:** No real PSP APIs are called (ASSUMP-001); payment is simulated end-to-end. **AC2:** Payment record stores status transitions in `payment_transactions` with a unique `mock_reference`. **AC3:** Terminal states are `SUCCESS` or `FAILED`; `PENDING` can resolve later or via timeout policy. | 8 | High |
| **US-020** | **FR-032** | As a **system**, I want **mock payment outcomes to drive order and reservation state**, so that **business rules stay consistent.** | **AC1:** On **`SUCCESS`**, order becomes confirmable/`Paid` path and stock is finalized per UC-03; reservation **consumed** appropriately. **AC2:** On **`FAILED`**, order stays unconfirmed/cancelled and **reservation is released** (BR-04, FR-032). **AC3:** On **`PENDING`**, reservation remains until success, failure, or TTL (BR-03). | 8 | High |
| **US-021** | **FR-033** | As an **Admin** (or **tester**), I want to **force mock payment to `SUCCESS` or `FAILED`**, so that **we can demo and test flows reliably.** | **AC1:** A controlled mechanism (admin action or test-only endpoint/flag) sets the next mock outcome without code changes. **AC2:** Forced outcome produces the same DB effects as natural simulation. **AC3:** Feature is disabled or protected in production-like configs if required by team policy. | 5 | Medium |
| **US-022** | **FR-034** | As a **Customer**, I want an **order confirmation record/receipt after successful mock payment**, so that **I have proof of purchase.** | **AC1:** On `SUCCESS`, an order confirmation exists with order number and line items. **AC2:** Receipt view or printable summary matches persisted totals. **AC3:** Confirmation is idempotent with payment reference (IC-06 alignment — no duplicate orders on retry). | 5 | High |

---

## Orders, shipping, and audit

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-023** | **FR-040**, **FR-041** | As a **Customer**, I want to **view order history and current status** across the defined lifecycle, so that **I can track my purchases.** | **AC1:** History lists all orders for the logged-in user chronologically. **AC2:** Status displays one of: Pending Payment, Paid, Packed, Shipped, Delivered, Cancelled (per FR-041). **AC3:** Order detail shows lines and totals consistent with snapshots. | 5 | High |
| **US-024** | **FR-042** | As a **Customer**, I want to **cancel an order only before it ships**, so that **I comply with business policy.** | **AC1:** Cancel is allowed when status is before `Shipped`. **AC2:** Cancel is **denied** when status is `Shipped` or `Delivered` (BR-05, IC-05). **AC3:** Successful cancel updates inventory/audit per UC-05. | 5 | Medium |
| **US-025** | **FR-043** | As an **Admin**, I want to **enter courier and tracking number when dispatching**, so that **customers can trace shipments.** | **AC1:** Admin can save courier name and tracking on the order/shipment entity. **AC2:** Values appear on customer order detail after save. **AC3:** Validation prevents empty tracking if business rules require it (team-defined minimum). | 3 | Medium |
| **US-026** | **FR-044** | As a **compliance-minded stakeholder**, I want **order state transitions logged with timestamp and actor**, so that **we have an audit trail.** | **AC1:** Each transition records actor: system, admin, or customer as applicable. **AC2:** Timestamp is stored in UTC or consistent TZ per team convention. **AC3:** Logs are queryable or exportable for demo (minimum: persisted rows in `audit_logs` or equivalent). | 5 | Medium |

---

## Admin inventory and authenticity

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-027** | **FR-050** | As an **Admin**, I want to **create, update, archive, and restock products and size variants**, so that **the catalog stays accurate.** | **AC1:** CRUD operations persist to `products` and `size_variants` with validation (SKU unique, non-negative stock). **AC2:** Archived/inactive products do not appear as purchasable per rules. **AC3:** Restock updates `stock_on_hand` and visibility (FR-052). | 8 | High |
| **US-028** | **FR-051** | As an **Admin**, I want to **set base price, overrides, and promotional discounts**, so that **pricing matches business decisions.** | **AC1:** Base price and variant overrides save correctly. **AC2:** Discount rules apply as defined (order totals reflect discounts). **AC3:** Historical orders keep snapshot prices (order_items unchanged by later edits). | 5 | Medium |
| **US-029** | **FR-052** | As a **Customer**, I want **sold-out variants marked unavailable**, so that **I cannot order stock that does not exist.** | **AC1:** When `stock_on_hand` hits zero, variant shows unavailable and cannot be added to cart. **AC2:** Catalog/listing reflects sold-out state clearly. **AC3:** Behavior matches IC-01 and reservation logic. | 3 | High |
| **US-030** | **FR-053**, **FR-054** | As an **Admin**, I want a **verification dashboard** to **approve or reject** pending sneakers, so that **only vetted items sell.** | **AC1:** Dashboard lists products in `PENDING` verification. **AC2:** Actions persist `AUTHENTIC_VERIFIED` or `REJECTED` with reviewer and timestamp (`authenticity_reviews`). **AC3:** Rejected items are not purchasable; verified items can appear per FR-055. | 8 | High |
| **US-031** | **FR-055** | As a **Customer**, I want to **purchase only `Authentic Verified` products**, so that **unverified inventory never checks out.** | **AC1:** Cart/checkout rejects lines for non-verified products (BR-01, IC-03). **AC2:** API cannot bypass check with crafted requests. **AC3:** E2E test: pending product never reaches `Paid`. | 5 | High |

---

## Email notifications (Spring Mail)

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-032** | **FR-060**, **FR-064** | As the **Vault Kicks team**, I want **Spring Boot Starter Mail** integrated with **reusable HTML/text templates** and placeholders, so that **transactional emails stay maintainable and consistent.** | **AC1:** Mail sender is configured via application properties (SMTP). **AC2:** Templates exist for welcome, order confirmation, and shipped (extensible per FR-064). **AC3:** Placeholders include at minimum: recipient name, order id, status, tracking where relevant. | 5 | Medium |
| **US-033** | **FR-061**, **FR-062**, **FR-063** | As a **Customer**, I want **emails for registration, order confirmation, and shipping**, so that **I am informed at key moments.** | **AC1:** Successful registration triggers welcome email (or queued per UC-01 A2). **AC2:** Mock payment `SUCCESS` triggers order confirmation email. **AC3:** Admin marking `Shipped` triggers shipping update email with tracking when present. | 8 | Medium |
| **US-034** | **FR-065** | As a **system operator**, I want **failed emails logged and retried asynchronously without blocking orders**, so that **checkout stays fast (BR-06).** | **AC1:** Send failure persists status in `notification_logs` (or equivalent). **AC2:** Retry runs async; checkout API returns success even if mail is deferred. **AC3:** Successful business transactions are **never** rolled back due to email failure alone. | 5 | High |

---

## Customer support

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-035** | **FR-070** | As a **Customer**, I want to **submit support tickets** for system or order issues, so that **I can get help.** | **AC1:** Ticket form captures issue type, description, and optional order reference. **AC2:** Submit persists a ticket record associated with the user. **AC3:** User receives confirmation (in-app or email per team choice). | 5 | Low |
| **US-036** | **FR-071** | As a **Customer**, I want to **request return/refund with reason and details**, so that **my case can be reviewed by admin.** | **AC1:** Request captures reason and attachments/metadata per schema. **AC2:** Request is tied to user and optionally order. **AC3:** Status is visible to customer (e.g., submitted / under review). | 5 | Low |

---

## Geographic shipping policy

| User Story ID | FR mapping | User story | Acceptance criteria (AC) | Story points | Priority |
|-----------------|------------|------------|--------------------------|--------------|----------|
| **US-040** | **FR-080** | As a **Customer** in one of the free-shipping cities, I want **my shipping fee to be ₱0**, so that **I see the expected cost.** | **AC1:** Saved address city matches Tier A list (case-insensitive). **AC2:** Checkout review and order totals show shipping **Free** and subtotal + shipping = grand total. **AC3:** Integration test or manual scenario confirms `shippingFee` persisted as zero on the order. | 3 | High |
| **US-041** | **FR-081** | As a **Customer** elsewhere in Cebu Province, I want **a clearly displayed ₱100 flat shipping fee**, so that **I am not surprised at checkout.** | **AC1:** Address province is Cebu, city not in Tier A, subtotal below threshold → quote returns flat fee. **AC2:** UI shows **PHP 100.00** and the flat-rate caption. **AC3:** Order `totalAmount` = subtotal + 100 for that scenario. | 3 | High |
| **US-042** | **FR-082** | As a **Customer** with a cart of **₱5,000 or more**, I want **shipping to be free**, so that **the threshold benefit applies automatically.** | **AC1:** Subtotal ≥ 5000 with a Tier B city still yields zero shipping fee. **AC2:** Tier label may be `FREE_THRESHOLD` vs `FREE_CITY`; customer sees **Free**. **AC3:** Order stores `shippingFee` = 0 and correct `totalAmount`. | 3 | High |
| **US-043** | **FR-083** | As a **Customer outside Cebu Province**, I want **a clear message that VaultKicks does not ship to my region**, so that **I am not stuck in an unrecoverable checkout state.** | **AC1:** Quote and initiate checkout return **400** with `UNSUPPORTED_SHIPPING_REGION`. **AC2:** Checkout review shows the red banner and disables Pay. **AC3:** No order or reservations created for that attempt. | 5 | High |

---

## Traceability summary (FR → user stories)

| FR range | User story IDs |
|----------|----------------|
| FR-001–006 | US-001–006 |
| FR-010–016 | US-007–013 |
| FR-017, FR-020a | US-037–038 |
| FR-020–025 | US-014–018 |
| FR-030–034 | US-019–022 |
| FR-040–044 | US-023–026 |
| FR-050–055 | US-027–031 |
| FR-060–065 | US-032–034 |
| FR-080–083 | US-040–043 |
| FR-070–071 | US-035–036 |

---

## Suggested sprint themes (initial)

| Sprint theme | User stories (examples) | Rationale |
|--------------|-------------------------|-----------|
| **Foundation + identity** | US-001–006 | RBAC, registration, login, profile, addresses, admin guard |
| **Branding + catalog** | US-007–013, US-037 *(guest browse — no auth required)* | FR-016 early visibility; discover and trust before cart |
| **Cart + reservation core** | US-014–018, US-038 *(add-to-cart auth gate for guests)* | Atomic validation, TTL, release — highest technical risk |
| **Mock payment + orders** | US-019–026 | End-to-end purchase path and post-purchase visibility |
| **Admin + email** | US-027–034 | Inventory, verification, notifications |
| **Support** | US-035–036 | Lower priority stretch for initial sprints |

---

*Document version: 1.0 — aligned with Vault Kicks SRS and Requirements baseline.*
