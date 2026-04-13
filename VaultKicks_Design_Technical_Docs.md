# Vault Kicks — Technical Design Artifacts

**Project:** Vault Kicks — Online Sneaker Shop with Mock Payment System  
**Purpose:** Design defense — DFD (Levels 0–2), ERD, 3-tier/MVC architecture, and UML class diagram  
**Source:** `Requirements.md` (FR/NFR, Data Dictionary, Business Rules)

---

## 1. Data Flow Diagram (DFD) Design

### 1.1 Level 0 — Context Diagram

External entities interact with the **Vault Kicks System**. Third-party channels used by the application (**SMTP / mail provider** for Spring Mail, **Mock Payment** boundary) are shown as external processes so data flows are explicit for defense.

**Legend (Mermaid):** rounded stadium = external entity; subgraph = system boundary.

```mermaid
flowchart LR
  subgraph EXT["External entities & channels"]
    C((Customer))
    A((Admin))
    MP((Mock Payment<br/>Channel))
    EM((Email / SMTP<br/>Provider))
  end

  subgraph VKS["Vault Kicks System"]
    SYS[[Core application<br/>Spring Boot]]
  end

  C <-->|Browse, cart, checkout,<br/>orders, profile| SYS
  A <-->|Inventory, verification,<br/>orders, audit| SYS
  SYS <-->|Payment requests /<br/>status callbacks| MP
  SYS -->|Outbound mail<br/>FR-060–065| EM
```

**Narrative:** Customers and Admins exchange business data with the system. Mock payment messages flow between the system and the mock gateway; outbound notifications flow to the mail provider without blocking core transactions (BR-06, FR-065).

---

### 1.2 Level 1 — Major Processes (Decomposition of Vault Kicks)

Five major processes align with **FR** groupings and **NFR-MNT-001** modular boundaries. Data stores follow the Data Dictionary (§8).

```mermaid
flowchart TB
  subgraph ENT["External entities"]
    C1((Customer))
    A1((Admin))
    MP1((Mock Payment))
    EM1((Email Provider))
  end

  P1[1. Identity Management<br/>FR-001–006]
  P2[2. Catalog / Discovery<br/>FR-010–016]
  P3[3. Reservation / Checkout<br/>FR-020–025]
  P4[4. Mock Payment<br/>FR-030–034]
  P5[5. Order Fulfillment<br/>FR-040–044 + FR-050–055]

  DS1[(D1: users<br/>addresses)]
  DS2[(D2: products<br/>variants<br/>images)]
  DS3[(D3: carts<br/>cart_items)]
  DS4[(D4: reservations<br/>orders<br/>order_items)]
  DS5[(D5: payments<br/>shipments<br/>notifications<br/>audit)]

  C1 <--> P1
  C1 <--> P2
  C1 <--> P3
  A1 <--> P1
  A1 <--> P5
  P1 <--> DS1
  P2 <--> DS2
  P3 <--> DS2
  P3 <--> DS3
  P3 <--> DS4
  P3 --> P4
  P4 <--> MP1
  P4 <--> DS4
  P4 <--> DS5
  P5 <--> DS2
  P5 <--> DS4
  P5 <--> DS5
  P5 --> EM1
```

**Process ↔ requirement mapping**

| Process | Scope |
|--------|--------|
| **1. Identity Management** | Registration, login/logout, profile, addresses, admin RBAC (FR-001–006) |
| **2. Catalog / Discovery** | Listing, detail, search/filter/sort, size stock, authenticity badge (FR-010–015); **FR-016** Vault Kicks logo on all pages (client-wide layout/branding) |
| **3. Reservation / Checkout** | Cart, totals, atomic validation, temporary locks, timeout, release (FR-020–025) |
| **4. Mock Payment** | Simulated lifecycle, states, receipt, admin/test overrides (FR-030–034) |
| **5. Order Fulfillment** | Order history/status, cancellation, shipping metadata, audit; admin inventory & verification (FR-040–044, FR-050–055) |

---

### 1.3 Level 2 — Checkout & Reservation Process (FR-020 to FR-025)

Decomposition of **Process 3** focusing on **atomic stock validation**, **temporary locks**, **timeout**, and **release** (BR-01–BR-03, IC-01–IC-02).

```mermaid
flowchart TB
  subgraph IN["Inputs"]
    CI((Customer))
    CFG[[Reservation TTL<br/>config e.g. 10 min]]
  end

  subgraph P3["3. Reservation / Checkout — Level 2"]
    direction TB
    P3a["3.1 Manage cart<br/>FR-020"]
    P3b["3.2 Compute totals<br/>FR-021"]
    P3c["3.3 Atomic stock check<br/>& place lock<br/>FR-022 FR-024"]
    P3d["3.4 Set expiry &<br/>link order context<br/>FR-023"]
    P3e["3.5 Release on cancel /<br/>fail / timeout<br/>FR-025"]
  end

  subgraph DS["Data stores"]
    Dcart[(carts / cart_items)]
    Dvar[(size_variants)]
    Dres[(inventory_<br/>reservations)]
    Dord[(orders)]
  end

  subgraph TM["Time / policy"]
    SCH[[Scheduler /<br/>expiry job]]
  end

  CI --> P3a
  P3a <--> Dcart
  P3a --> P3b
  P3b --> P3c
  P3c <--> Dvar
  P3c <--> Dres
  P3c --> P3d
  P3d <--> Dres
  P3d <--> Dord
  CFG --> P3d
  P3e <--> Dres
  P3e <--> Dvar
  P3e <--> Dord
  SCH -->|expire ACTIVE → EXPIRED<br/>FR-023| Dres
  SCH --> P3e
```

**Behavior summary (defense talking points)**

| Sub-process | FR | Mechanism |
|-------------|-----|-----------|
| **3.1** | FR-020 | CRUD cart lines; enforce purchasable products (BR-01). |
| **3.2** | FR-021 | Subtotal, shipping fee, grand total from snapshots and rules. |
| **3.3** | FR-022, FR-024 | **Single transaction:** re-check `stock_on_hand` vs committed + active reservations; insert `inventory_reservations` rows; **IC-01** invariant. |
| **3.4** | FR-023 | `expires_at = now() + TTL`; status `ACTIVE`; associate `order_id` when order exists (BR-02). |
| **3.5** | FR-025 | On cancel, mock `FAILED`, or expiry: set reservation `RELEASED`/`EXPIRED`, restore availability for other buyers (BR-03). |

---

## 2. ERD Design (Database Layer)

Mermaid `erDiagram` with PK/FK and cardinality. **M:N** between **orders** and **size_variants** is resolved through **order_items** (and cart flow uses **cart_items** similarly).

**`products` table (metadata):** The entity below lists **`string brand`**, **`string model`**, and **`string colorway`** explicitly (with `sku`, `condition`, `description`, `base_price`, `verification_status`, `is_active`, timestamps), matching Data Dictionary **§8.3** and **FR-011** / **FR-013** (detail and discovery).

**Cardinality reference**

| Relationship | Cardinality |
|--------------|-------------|
| users → addresses | 1 : N (FR-005: multiple shipping addresses per user) |
| orders → addresses | N : 1 (each order references one ship-to **Address** row) |
| users → carts | 1 : 1 |
| carts → cart_items | 1 : N |
| products → size_variants | 1 : N |
| users → orders | 1 : N |
| orders → order_items | 1 : N |
| order_items → size_variants | N : 1 |
| orders ↔ size_variants (logical M:N) | **via order_items** |
| orders → shipments | 1 : 1 |
| orders → payment_transactions | 1 : N |

```mermaid
erDiagram
  users {
    uuid id PK
    string email UK
    string password_hash
    enum role
    string first_name
    string last_name
    string phone_number
    boolean is_active
    timestamp created_at
    timestamp updated_at
  }

  addresses {
    uuid id PK
    uuid user_id FK
    string label
    string recipient_name
    string phone_number
    string street_address
    string barangay
    string city
    string province
    string zip_code
    boolean is_default
    timestamp created_at
    timestamp updated_at
  }

  products {
    uuid id PK
    string sku UK
    string brand
    string model
    string colorway
    enum condition
    text description
    decimal base_price
    enum verification_status
    boolean is_active
    timestamp created_at
    timestamp updated_at
  }

  product_images {
    uuid id PK
    uuid product_id FK
    string image_url
    int sort_order
    timestamp created_at
  }

  size_variants {
    uuid id PK
    uuid product_id FK
    string size_label
    int stock_on_hand
    decimal price_override
    boolean is_available
    timestamp created_at
    timestamp updated_at
  }

  authenticity_reviews {
    uuid id PK
    uuid product_id FK
    uuid reviewed_by FK
    enum decision
    text notes
    timestamp reviewed_at
  }

  carts {
    uuid id PK
    uuid user_id FK
    timestamp created_at
    timestamp updated_at
  }

  cart_items {
    uuid id PK
    uuid cart_id FK
    uuid size_variant_id FK
    int quantity
    decimal unit_price_snapshot
    timestamp created_at
    timestamp updated_at
  }

  inventory_reservations {
    uuid id PK
    uuid size_variant_id FK
    uuid user_id FK
    uuid order_id FK
    int reserved_qty
    enum status
    timestamp expires_at
    timestamp created_at
    timestamp updated_at
  }

  orders {
    uuid id PK
    string order_number UK
    uuid user_id FK
    uuid address_id FK
    enum status
    decimal subtotal_amount
    decimal shipping_fee
    decimal discount_amount
    decimal total_amount
    enum payment_status
    timestamp created_at
    timestamp updated_at
  }

  order_items {
    uuid id PK
    uuid order_id FK
    uuid product_id FK
    uuid size_variant_id FK
    int quantity
    decimal unit_price
    decimal line_total
    timestamp created_at
  }

  payment_transactions {
    uuid id PK
    uuid order_id FK
    string provider
    string mock_reference UK
    enum status
    decimal amount
    timestamp requested_at
    timestamp resolved_at
    string failure_reason
    timestamp created_at
    timestamp updated_at
  }

  shipments {
    uuid id PK
    uuid order_id FK
    string courier_name
    string tracking_number
    timestamp shipped_at
    timestamp delivered_at
    timestamp created_at
    timestamp updated_at
  }

  notification_logs {
    uuid id PK
    uuid user_id FK
    uuid order_id FK
    enum channel
    enum template_code
    string recipient
    string subject
    enum send_status
    int attempt_count
    text last_error
    timestamp sent_at
    timestamp created_at
    timestamp updated_at
  }

  audit_logs {
    uuid id PK
    uuid actor_user_id FK
    string action
    string entity_type
    uuid entity_id
    json before_state
    json after_state
    timestamp created_at
  }

  users ||--o{ addresses : "1 N"
  users ||--|| carts : "1 1"
  carts ||--o{ cart_items : "1 N"
  cart_items }o--|| size_variants : "N 1"
  products ||--o{ product_images : "1 N"
  products ||--o{ size_variants : "1 N"
  products ||--o{ authenticity_reviews : "1 N"
  users ||--o{ authenticity_reviews : "admin 1 N"
  users ||--o{ orders : "1 N"
  addresses ||--o{ orders : "1 N"
  orders ||--o{ order_items : "1 N"
  products ||--o{ order_items : "1 N"
  size_variants ||--o{ order_items : "1 N"
  orders ||--o{ payment_transactions : "1 N"
  orders ||--|| shipments : "1 1"
  size_variants ||--o{ inventory_reservations : "1 N"
  users ||--o{ inventory_reservations : "1 N"
  orders ||--o{ inventory_reservations : "0 N"
  users ||--o{ notification_logs : "1 N"
  orders ||--o{ notification_logs : "0 N"
  users ||--o{ audit_logs : "0 N"
```

**FK summary**

| Child entity | Foreign key(s) |
|--------------|----------------|
| addresses | user_id → users.id |
| carts | user_id → users.id |
| cart_items | cart_id → carts.id; size_variant_id → size_variants.id |
| product_images | product_id → products.id |
| size_variants | product_id → products.id |
| authenticity_reviews | product_id → products.id; reviewed_by → users.id |
| inventory_reservations | size_variant_id → size_variants.id; user_id → users.id; order_id → orders.id (nullable) |
| orders | user_id → users.id; address_id → addresses.id |
| order_items | order_id → orders.id; product_id → products.id; size_variant_id → size_variants.id |
| payment_transactions | order_id → orders.id |
| shipments | order_id → orders.id |
| notification_logs | user_id → users.id; order_id → orders.id (nullable) |
| audit_logs | actor_user_id → users.id (nullable) |

### Data Dictionary — `addresses` table

This table persists **saved shipping locations** for a **Vault Kicks** account. It aligns with the UML **`Address`** class (`VaultKicks_UML_Models.md`) and **FR-005** (multiple addresses per customer). **`orders.address_id`** points to the **specific** address used for that purchase (shipping details are not inferred only from the user).

| Field | Type / constraint | Purpose |
|--------|-------------------|--------|
| `id` | PK, UUID | Row identifier |
| `user_id` | FK → `users.id`, not null | Owner (**1:N** user to addresses) |
| `label` | string, not null | Friendly name (e.g. `Home`, `Office`) |
| `recipient_name` | string, not null | Consignee |
| `phone_number` | string, not null | Contact at delivery |
| `street_address` | string, not null | Street / building line |
| `barangay` | string, not null | Barangay (local admin) |
| `city` | string, not null | City |
| `province` | string, not null | Province |
| `zip_code` | string, not null | Postal / ZIP code |
| `is_default` | boolean, default false | Default address for checkout (at most one per user) |
| `created_at`, `updated_at` | timestamp | Audit |

**Implementation note:** The baseline SRS `Requirements.md` §8.2 uses the name `shipping_addresses` with `line1`/`line2`/`country`; this design document’s **`addresses`** schema is the **canonical technical view** for UML and new migrations. Teams may map legacy `shipping_addresses` columns to `street_address` / `barangay` / `zip_code` via migration or a one-time data transform.

---

## 3. System Architecture (3-Tier & MVC)

High-level view: **Client** (React or Thymeleaf), **Application** (Spring Boot MVC + domain services), **MySQL**; **Email** (Spring Mail → SMTP) and **Mock Payment Service** as external components connected to the application layer.

```mermaid
flowchart TB
  subgraph T1["Presentation tier — Client"]
    WEB["Web UI<br/>React SPA and/or Thymeleaf"]
  end

  subgraph T2["Application tier — Spring Boot (MVC)"]
    direction TB
    CTRL["Controllers (@Controller / @RestController)"]
    SVC["Services<br/>Identity, Catalog, Checkout,<br/>Reservation, Order, Admin"]
    MVC["Spring MVC + validation + security"]
    CTRL --> MVC --> SVC
  end

  subgraph T3["Data tier"]
    MYSQL[("MySQL<br/>schemas per Data Dictionary")]
  end

  subgraph EXT["External components"]
    MAIL["Email Notification Service<br/>Spring Mail → SMTP"]
    MOCK["Mock Payment Service<br/>provider abstraction"]
  end

  WEB <-->|HTTPS JSON or form posts| CTRL
  SVC <-->|JDBC / JPA| MYSQL
  SVC -->|async send FR-065| MAIL
  SVC <-->|initiate / callback<br/>FR-030–032| MOCK
```

**Layer responsibilities**

| Layer | Responsibility |
|--------|----------------|
| **Client** | Catalog UX, cart, checkout, profile; admin dashboards; calls REST or server-rendered endpoints. |
| **Application** | Controllers, DTOs, **MVC** flow; services enforce BR/IC; transactional boundaries for stock (NFR-DAT-001, NFR-PER-003). |
| **Database** | Persistent entities; indexes per §11 `Requirements.md`. |
| **Spring Mail** | Template-based emails (FR-060–064); failures logged and retried without rolling back business commits. |
| **Mock Payment** | Simulated `PENDING` / `SUCCESS` / `FAILED`; replaceable implementation behind **PaymentProvider** (NFR-MNT-002). |

---

## 4. Object-Oriented Design (UML Class Diagram)

Encapsulation (private fields + accessors), **BaseEntity** for audit timestamps, **PaymentProvider** abstraction for mock payment, and domain methods aligned with checkout and authenticity (FR-053–054). This diagram is **synchronized** with `VaultKicks_UML_Models.md`: **`User` 1:N `Address`**, **`Order` → `Address`** for ship-to details, and full **`Product`** metadata (**brand**, **model**, **colorway**).

```mermaid
classDiagram
  class BaseEntity {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    +getId() UUID
    +getCreatedAt() Instant
    +getUpdatedAt() Instant
  }

  class User {
    -String email
    -String passwordHash
    -UserRole role
    -String firstName
    -String lastName
    -String phoneNumber
    -boolean active
    +getEmail() String
    +setEmail(String) void
  }

  class Address {
    -String label
    -String recipientName
    -String phoneNumber
    -String streetAddress
    -String barangay
    -String city
    -String province
    -String zipCode
    -boolean isDefault
    +validate() boolean
    +markDefault() void
  }

  class Product {
    -String sku
    -String brand
    -String model
    -String colorway
    -ProductCondition condition
    -String description
    -BigDecimal basePrice
    -VerificationStatus verificationStatus
    -boolean active
    +isPurchasable() boolean
  }

  class SizeVariant {
    -int stockOnHand
    -String sizeLabel
    +getStockOnHand() int
  }

  class InventoryReservation {
    -ReservationStatus status
    -int reservedQty
    -Instant expiresAt
    +getStatus() ReservationStatus
  }

  class Order {
    -String orderNumber
    -OrderStatus status
    -BigDecimal subtotalAmount
    -BigDecimal shippingFee
    -BigDecimal discountAmount
    -BigDecimal totalAmount
    -PaymentStatus paymentStatus
    +getStatus() OrderStatus
    +calculateTotals() void
  }

  class CheckoutService {
    -ReservationService reservationService
    -OrderService orderService
    -PaymentProvider paymentProvider
    +checkout(UUID userId, UUID addressId) CheckoutResult
  }

  class OrderService {
    +createPendingOrder(UUID userId, UUID addressId, CheckoutCommand cmd) Order
    +confirmPaidAndFulfill(UUID orderId) void
  }

  class ReservationService {
    -InventoryReservationRepository reservationRepository
    -SizeVariantRepository sizeVariantRepository
    +reserveStock(UUID userId, List~CartLine~ lines, Duration ttl) ReservationBatch
    +releaseReservation(UUID reservationId) void
    +expireStaleReservations() int
  }

  class PaymentProvider {
    <<interface>>
    +processMockPayment(PaymentRequest req) PaymentResult
  }

  class MockPaymentService {
    -PaymentTransactionRepository txRepository
    +processMockPayment(PaymentRequest req) PaymentResult
  }

  class AuthenticityService {
    -ProductRepository productRepository
    -AuditService auditService
    +verifyAuthenticity(UUID productId, UUID adminId, VerificationDecision d) void
  }

  class ProductVerificationFacade {
    +verifyAuthenticity(UUID productId, UUID adminId, VerificationDecision d) void
  }

  BaseEntity <|-- User
  BaseEntity <|-- Address
  BaseEntity <|-- Product
  BaseEntity <|-- SizeVariant
  BaseEntity <|-- InventoryReservation
  BaseEntity <|-- Order

  User "1" o-- "*" Address : owns
  User "1" o-- "*" Order : places
  Order "*" --> "1" Address : shipsTo

  CheckoutService --> ReservationService : uses
  CheckoutService --> OrderService : uses
  CheckoutService --> PaymentProvider : uses
  PaymentProvider <|.. MockPaymentService : implements
  AuthenticityService --> Product : updates
  ProductVerificationFacade --> AuthenticityService : delegates
  ReservationService --> SizeVariant : locks stock for
  ReservationService --> InventoryReservation : creates
```

**Design notes**

- **Encapsulation:** Entity fields are private; persistence and business rules stay inside aggregates/services as appropriate for your chosen pattern (anemic entities + rich services vs DDD — diagram shows common Spring style).
- **Inheritance:** `BaseEntity` centralizes `id`, `created_at`, `updated_at` for consistent auditing (aligned with §8 fields).
- **`User` and `Address` (FR-005):** A customer maintains **many** saved **`Address`** rows; **`Order`** references **one** **`Address`** for shipping (ERD: `orders.address_id` → `addresses.id`), not the user alone.
- **Abstraction:** `PaymentProvider` allows swapping **MockPaymentService** for a real gateway later (NFR-MNT-002).
- **Methods:** `reserveStock()` maps to FR-022/FR-024; `processMockPayment()` to FR-030–032; `verifyAuthenticity()` to FR-053–054 and admin verification flow.
- **`Product` metadata:** Private fields **`brand`**, **`model`**, **`colorway`**, and related attributes align with **FR-011** / **FR-013** and `VaultKicks_UML_Models.md`.

---

## 5. Traceability (Quick Reference)

| Artifact | Requirements coverage |
|----------|------------------------|
| DFD L0 | Actors + external mail/payment channels |
| DFD L1 | Five process areas + shared data stores; Process 2 spans FR-010–016 (including **FR-016** logo on all pages) |
| DFD L2 | FR-020–025, BR-01–BR-03, IC-01–IC-02 |
| ERD | Data Dictionary §8, relationship map §9; **`addresses`** table + `orders.address_id` (see §2 Data Dictionary supplement) |
| Architecture | NFR modularization, Spring MVC, MySQL, FR-060, FR-030; presentation tier implements **FR-016** (shared layout with Vault Kicks logo) |
| Client / shared layout | **FR-016** — Vault Kicks logo on every customer and admin page |
| UML | Encapsulation, BaseEntity, PaymentProvider, key service methods; **`Product`** maps to **FR-011** (**brand**, **model**, **colorway**); **`Address`** + **`User` 1:N** + **`Order` → `Address`** align with **FR-005** and ship-to semantics (synced with `VaultKicks_UML_Models.md`) |

---

## 6. Backend scaffold — mapping to DFD Level 2 (checkout)

The Java Spring Boot scaffold under **`backend/`** (`com.vaultkicks`) implements the **Reservation / Checkout** decomposition from **§1.3 Level 2** (`VaultKicks_Design_Technical_Docs.md`) and aligns entities with **`VaultKicks_UML_Models.md`** and the SRS Data Dictionary.

| DFD Level 2 process | Primary code artifacts | FR / notes |
|---------------------|-------------------------|------------|
| **P3.1 Manage cart** | `CartService#getOrCreateForUser`, `CartController`, `Cart` / `CartItem` entities | FR-020; US-014 |
| **P3.2 Compute totals** | `CheckoutService#startCheckout` (subtotal, shipping placeholder, total) | FR-021 |
| **P3.3 Atomic stock check & place lock** | `StockService#reserveStock`, `SizeVariantRepository#findByIdForUpdate`, per-variant JVM monitors, sum of `ACTIVE` reservations | FR-022, FR-024; IC-01 |
| **P3.4 Set expiry & link order** | `vaultkicks.reservation.ttl-minutes` → `expiresAt`; `InventoryReservation` linked to `Order` after persist | FR-023; BR-02 |
| **P3.5 Release** | `StockService#releaseReservation` (call from cancel / mock-fail / scheduler — to be wired) | FR-025 |

**Customer → DB path:** `CheckoutController` (`POST /api/v1/checkout/start`) accepts **userId** + **addressId** (DFD Customer input), delegates to `CheckoutService`, which reads **Dcart** (cart lines), **Dvar** (`SizeVariant` pessimistic lock), **Dres** (reservations), **Dord** (`Order` + `OrderItem` snapshots with `unitPriceSnapshot`).

**Customer DFD (`VaultKicks_DFD_Customer.md`):** Level 1 **4.0 Checkout & Payment** and **3.x Cart** processes are supported by the same services; Level 0 **Payment Gateway** is not yet invoked from this scaffold (next: mock payment controller per FR-030–032).

---

*Diagrams use [Mermaid](https://mermaid.js.org/) for rendering in GitHub, VS Code, and compatible Markdown previewers.*
