# Vault Kicks — UML Models (Mermaid)

**Sources of truth:** `IEEE_SRS_VaultKicks_V1.md`, `Requirements.md` (Data Dictionary §8, UC-03, BR/IC)  
**Purpose:** Technical defense — class model, checkout activity model, and state models for `Order` and `InventoryReservation`.

---

## 1. Class model (refined class diagram)

### 1.1 Technical narrative

This diagram maps **all fifteen core entities** from the Data Dictionary to a **domain-oriented class model**. Each entity class carries its own `id` (UUID), `createdAt`, and `updatedAt` fields directly, with no shared base class. **Associations** mirror the ERD: a **`User`** owns **many `Address`** records (**1:N**, **FR-005**); **`Order`** references a **specific `Address`** for shipping (not merely the user), so fulfillment uses the snapshot of ship-to details. **Aggregation** models carts composed of **`CartItem`** lines referencing **`SizeVariant`**; orders **aggregate** **`OrderItem`** snapshots and link to a single **`Shipment`**. **`Product`** maintains a **one-to-many (1:N)** aggregation to **`SizeVariant`**. **`PaymentProvider`** is an **abstraction**; **`MockPaymentProvider`** implements mock lifecycle (FR-030–034, NFR-MNT-002). **`CheckoutService`** and **`ReservationService`** coordinate **`reserveStock()`**, **`processMockPayment()`**, and reservation lifecycle per UC-03 and IC-01–IC-02.

Public methods are representative **application-layer** operations; attributes follow **private** encapsulation with accessors implied.

#### Design notes — `Product` (§8.3, FR-011, FR-013)

The **`Product`** class lists **private** fields that **fully align** with the Data Dictionary: **`sku`**, **`brand`**, **`model`**, **`colorway`**, **`condition`**, **`description`**, **`basePrice`**, **`verificationStatus`**, and **`active`**. The **`colorway`** attribute is **essential** for **FR-011 (Product Details)** — customers must see **brand**, **model**, and **colorway** among the full metadata on the detail view. Together, **`brand`**, **`model`**, and **`colorway`** also support **catalog discovery** under **FR-013** (filtering and keyword behavior can index or match these fields alongside price and availability). **`colorway`** is nullable in storage (§8.3) but remains a first-class attribute in the model for detail pages and search/filter logic.

#### Design notes — `Address` (FR-005, checkout)

The **`Address`** entity models **multiple saved shipping locations** per **`User`** (**1:N**). Fields **`label`**, **`recipientName`**, **`phoneNumber`**, **`streetAddress`**, **`barangay`**, **`city`**, **`province`**, **`zipCode`**, and **`isDefault`** support the **`addresses`** table in `VaultKicks_Design_Technical_Docs.md`. **`Order`** references a **specific `Address`** via association (`shipsTo`) so fulfillment uses the chosen address row, not only the user identity.

**Design notes — Guest / Unregistered User (FR-017, FR-020a)**
A `GuestSession` is a lightweight, transient (non-persisted) object that represents an unauthenticated visitor. It carries no `id`, `createdAt`, or `updatedAt` fields because it is never written to the database. `GuestSession` has a dependency on `Product`, `SizeVariant`, and `Cart` for read-only browsing. When a guest attempts to add to cart, `CartService` (or the UI layer) checks authentication state and raises an `AuthRequiredException`, directing the user to registration or login (FR-020a). No cart row is created for a guest.

### 1.2 Mermaid — class diagram

```mermaid
classDiagram
  direction TB

  class User {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -String email
    -String passwordHash
    -UserRole role
    -String firstName
    -String lastName
    -String phoneNumber
    -boolean active
    +register() void
    +authenticate() SessionToken
    +hasRole(UserRole r) boolean
  }

  class Address {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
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
    -UUID id
    -Instant createdAt
    -Instant updatedAt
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

  note for Product "§8.3 Data Dictionary. FR-011: brand, model, colorway on product detail. FR-013: facets for search/filter."

  class ProductImage {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -String imageUrl
    -int sortOrder
    +getDisplayUrl() String
  }

  class SizeVariant {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -String sizeLabel
    -int stockOnHand
    -BigDecimal priceOverride
    -boolean available
    +getEffectivePrice() BigDecimal
    +hasAvailableStock(int qty) boolean
  }

  class AuthenticityReview {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -VerificationDecision decision
    -String notes
    -Instant reviewedAt
    +recordDecision() void
  }

  class Cart {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    +getOrCreateForUser(UUID userId) Cart
    +clear() void
  }

  class CartItem {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -int quantity
    -BigDecimal unitPriceSnapshot
    +updateQuantity(int q) void
    +lineSubtotal() BigDecimal
  }

  class InventoryReservation {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -int reservedQty
    -ReservationStatus status
    -Instant expiresAt
    +isActive() boolean
    +release() void
    +markConsumed() void
    +markExpired() void
  }

  class Order {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -String orderNumber
    -OrderStatus status
    -BigDecimal subtotalAmount
    -BigDecimal shippingFee
    -BigDecimal discountAmount
    -BigDecimal totalAmount
    -PaymentStatus paymentStatus
    +calculateTotals() void
    +transitionTo(OrderStatus next) void
    +canCancel() boolean
  }

  class OrderItem {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -int quantity
    -BigDecimal unitPrice
    -BigDecimal lineTotal
    +immutableSnapshot() void
  }

  class PaymentTransaction {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -String provider
    -String mockReference
    -PaymentTxnStatus status
    -BigDecimal amount
    -Instant requestedAt
    -Instant resolvedAt
    -String failureReason
    +resolveTerminalStatus() void
  }

  class Shipment {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -String courierName
    -String trackingNumber
    -Instant shippedAt
    -Instant deliveredAt
    +recordDispatch() void
  }

  class NotificationLog {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -NotificationChannel channel
    -TemplateCode templateCode
    -String recipient
    -String subject
    -NotificationSendStatus sendStatus
    -int attemptCount
    -String lastError
    -Instant sentAt
    +enqueueRetry() void
  }

  class AuditLog {
    -UUID id
    -Instant createdAt
    -Instant updatedAt
    -String action
    -String entityType
    -UUID entityId
    -JsonNode beforeState
    -JsonNode afterState
    +append() void
  }

  class PaymentProvider {
    <<interface>>
    +processMockPayment(PaymentRequest req) PaymentResult
    +supportsProvider(String id) boolean
  }

  class MockPaymentProvider {
    -String defaultProviderId
    +processMockPayment(PaymentRequest req) PaymentResult
    +forceOutcomeForDemo(UUID orderId, PaymentTxnStatus s) void
  }

  class ReservationService {
    -InventoryReservationRepository resRepo
    -SizeVariantRepository variantRepo
    +reserveStock(UUID userId, List lines, Duration ttl) ReservationBatch
    +releaseReservation(UUID reservationId) void
    +expireDueReservations() int
  }

  class OrderService {
    +createPendingOrder(UUID userId, CheckoutCommand cmd) Order
    +confirmPaidAndFulfill(UUID orderId) void
    +cancelOrFail(UUID orderId) void
  }

  class CheckoutService {
    -ReservationService reservationService
    -PaymentProvider paymentProvider
    -OrderService orderService
    +checkout(UUID userId, CheckoutCommand cmd) CheckoutResult
  }

  class GuestSession {
    +browseProducts() List~Product~
    +viewProductDetail(UUID productId) Product
    +searchAndFilter(SearchQuery q) List~Product~
    +addToCart() AuthRequiredException
  }

  CheckoutService --> OrderService

  PaymentProvider <|.. MockPaymentProvider : realization
  CheckoutService --> PaymentProvider : dependency
  CheckoutService --> ReservationService
  User "1" o-- "*" Address : owns
  User "1" *-- "1" Cart : owns
  Cart o-- "*" CartItem : aggregates
  CartItem "*" --> "1" SizeVariant : references
  Product "1" *-- "*" ProductImage : aggregates
  Product "1" *-- "*" SizeVariant : one Product many SizeVariants
  Product "1" *-- "*" AuthenticityReview : aggregates
  User "1" --> "*" AuthenticityReview : reviews
  User "1" o-- "*" Order : places
  Order "*" --> "1" Address : shipsTo
  Order "1" *-- "*" OrderItem : aggregates
  OrderItem "*" --> "1" Product : snapshot
  OrderItem "*" --> "1" SizeVariant : snapshot
  Order "1" o-- "*" PaymentTransaction : logs
  Order "1" *-- "1" Shipment : aggregates
  SizeVariant "1" <-- "*" InventoryReservation : locks
  User "1" <-- "*" InventoryReservation : holds
  Order "1" o-- "0..*" InventoryReservation : optionalLink
  User "1" o-- "*" NotificationLog : receives
  Order "1" o-- "*" NotificationLog : relates
  User "1" o-- "*" AuditLog : actor
  GuestSession ..> Product : browses
  GuestSession ..> SizeVariant : views stock
  GuestSession ..> Cart : blocked — auth required
```

---

## 2. Activity model — checkout with temporary reservation (UC-03)

### 2.1 Technical narrative

Before checkout is reachable, the system enforces an **auth gate** at the add-to-cart step: guest users who click "Add to Cart" are shown a registration/login prompt (FR-020a) and no cart row or reservation is created until they authenticate. This **activity-oriented workflow** implements **UC-03** and aligns with **SF-01**. The customer **Proceed to Checkout** triggers **line-level stock validation** and a **decision** on availability (**BR-01**, **IC-03**). On success, a **transactional reservation** runs (**FR-022**, **FR-024**, **IC-01**). An **`Order`** in **`PENDING_PAYMENT`** is created before **mock payment** (**FR-032**). The **mock outcome** branches **`SUCCESS`**, **`FAILED`**, and **`PENDING`/timeout** (reservation TTL per **FR-023**, **IC-02**). On **`SUCCESS`**, stock is finalized and the order moves toward **paid** fulfillment; **order confirmation**, **audit**, and **order confirmation email** are shown as **parallel** activities (email is **async** per **FR-065** / **BR-06** — business commit is not rolled back if mail fails). **`FAILED`** or **timeout** releases the reservation (**FR-025**) and cancels or leaves the order unconfirmed per policy.

### 2.2 Mermaid — activity diagram (flowchart)

```mermaid
flowchart TB
  GuestClick([Guest: clicks Add to Cart]) --> AuthCheck{User authenticated?}
  AuthCheck -->|No| ShowPrompt[Show register / log in prompt modal]
  ShowPrompt --> UserDecision{User action?}
  UserDecision -->|Dismiss| EndBrowse([End: continue browsing as guest])
  UserDecision -->|Register or Log In| AuthSuccess[Authentication succeeds]
  AuthSuccess --> Start
  AuthCheck -->|Yes| Start
  Start([Customer: Proceed to Checkout]) --> ValidateCart[Validate cart lines and product eligibility]
  ValidateCart --> StockGate{All lines have sufficient<br/>available stock?}

  StockGate -->|No| Block[Block checkout with message]
  Block --> EndFail([End: checkout not started])

  StockGate -->|Yes| TxReserve["Transactional: atomic stock check<br/>+ create ACTIVE reservations + TTL"]
  TxReserve --> ReserveOK{Reservation<br/>committed?}

  ReserveOK -->|No| Block

  ReserveOK -->|Yes| CreateOrder[Create Order + lines<br/>status PENDING_PAYMENT]
  CreateOrder --> MockPay[Initiate mock payment<br/>status PENDING]

  MockPay --> PayDecision{Mock payment outcome?}

  PayDecision -->|SUCCESS| CommitStock[Finalize stock deduction<br/>set order PAID / payment SUCCESS]
  CommitStock --> Fork{Parallel post-success work}

  Fork --> PathA[Persist order confirmation / receipt]
  Fork --> PathB[Append audit log entry]
  Fork --> PathC[Queue order confirmation email async]

  PathA --> Join([Join])
  PathB --> Join
  PathC --> Join

  Join --> EndOk([End: checkout success])

  PayDecision -->|FAILED| ReleaseFail[Release reservations<br/>FR-025]
  ReleaseFail --> OrderFail[Mark order unconfirmed / cancelled<br/>per FR-032]
  OrderFail --> EndPayFail([End: payment failed])

  PayDecision -->|PENDING then timeout| Expire[Reservation TTL expires<br/>FR-023 / IC-02]
  Expire --> ReleaseTO[Release reservations EXPIRED/RELEASED]
  ReleaseTO --> CancelOrder[Auto-cancel order<br/>UC-03 A3]
  CancelOrder --> EndTO([End: timeout / pending expired])
```

---

## 3. State transition models

### 3.1 Order entity — technical narrative

**`Order.status`** follows **FR-041** and **FR-042**. **`PENDING_PAYMENT`** transitions to **`PAID`** only when mock payment succeeds (**BR-04**, **IC-04**). **`CANCELLED`** is reachable from **`PENDING_PAYMENT`** (failure, timeout, user cancel) and from **`PAID`** / **`PACKED`** only **before shipment** (**BR-05**, **IC-05**). **`SHIPPED`** and **`DELIVERED`** do **not** transition to **`CANCELLED`** in this model. Fulfillment progresses **`PAID` → `PACKED` → `SHIPPED` → `DELIVERED`** (admin/system actions per FR-043). Guest users never reach this state machine — an `Order` is only created for authenticated `Customer` accounts after the add-to-cart auth gate (FR-020a) and a successful reservation.

### 3.2 Mermaid — state diagram (`Order`)

```mermaid
stateDiagram-v2
  [*] --> PENDING_PAYMENT : Create order after reservation

  PENDING_PAYMENT --> PAID : Mock payment SUCCESS
  PENDING_PAYMENT --> CANCELLED : User cancel / payment FAILED / timeout / release

  PAID --> PACKED : Admin fulfillment
  PACKED --> SHIPPED : Dispatch FR-043

  SHIPPED --> DELIVERED : Confirm delivery

  PAID --> CANCELLED : Customer cancel before ship FR-042
  PACKED --> CANCELLED : Cancel before ship

  note right of PENDING_PAYMENT
    payment_status must align with IC-04
  end note
```

### 3.3 InventoryReservation entity — technical narrative

**`InventoryReservation.status`** starts **`ACTIVE`** when the lock is placed (**FR-022**). From **`ACTIVE`**, exactly one terminal path applies: **`CONSUMED`** when payment succeeds and stock is committed; **`RELEASED`** on cancel, mock **`FAILED`**, or explicit release (**FR-025**); **`EXPIRED`** when **`expires_at`** passes without completion (**FR-023**, **IC-02**). Terminal states do not transition further in the baseline model. Reservations are only created for authenticated users; the guest add-to-cart auth gate (FR-020a) ensures no reservation attempt is ever made for an unauthenticated session.

### 3.4 Mermaid — state diagram (`InventoryReservation`)

```mermaid
stateDiagram-v2
  [*] --> ACTIVE : Checkout reserves stock

  ACTIVE --> CONSUMED : Payment SUCCESS<br/>stock committed
  ACTIVE --> RELEASED : Cancel / FAILED /<br/>manual release FR-025
  ACTIVE --> EXPIRED : now greater than expires_at IC-02

  CONSUMED --> [*]
  RELEASED --> [*]
  EXPIRED --> [*]
```

---

## 4. Rendering notes

- **GitHub / VS Code:** Native Mermaid preview supports `classDiagram`, `flowchart`, and `stateDiagram-v2`.
- **`Product` / §8.3:** The class lists **`brand`**, **`model`**, **`colorway`** (with other fields); **`Product` → `SizeVariant`** is modeled as **one-to-many** on the diagram edge.
- **`GuestSession`:** Non-persisted transient class — no `id`, `createdAt`, or `updatedAt` fields. Dashed dependency arrows (`..>`) to `Product`, `SizeVariant`, and `Cart` reflect read-only browsing access and the blocked add-to-cart path.
- **`note for Product`:** Requires a recent Mermaid version; if preview fails, move the note text into §1.1 Design notes only.
- **Class diagram size:** If the renderer clips, split **entities** vs **services** into two diagrams while keeping the same relationships in the narrative.
- **Traceability:** Class names align with the technical **`addresses`** table / **`User`–`Address`–`Order`** associations; **`products`** → `Product`, etc.

---

*Vault Kicks — UML models v1 — aligned with SRS and Requirements §8.*
