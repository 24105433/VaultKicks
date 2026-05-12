# Vault Kicks — UML Models (PlantUML)

**Sources of truth:** `IEEE_SRS_VaultKicks_V1.md`, `Requirements.md` (Data Dictionary §8, UC-03, BR/IC)  
**Purpose:** Technical defense — class model, checkout activity model, and state models for `Order` and `InventoryReservation`.

---

## 1. Class model (refined class diagram)

### 1.1 Technical narrative

This diagram maps **all fifteen core entities** from the Data Dictionary to a **domain-oriented class model**. Each entity class carries its own `id` (UUID), `createdAt`, and `updatedAt` fields directly, with no shared base class. **Associations** mirror the ERD: a **`User`** owns **many `Address`** records (**1:N**, **FR-005**); **`Order`** references a **specific `Address`** for shipping (not merely the user), so fulfillment uses the snapshot of ship-to details. **Aggregation** models carts composed of **`CartItem`** lines referencing **`SizeVariant`**; orders **aggregate** **`OrderItem`** snapshots and link to a single **`Shipment`**. **`Product`** maintains a **one-to-many (1:N)** composition to **`Colorway`**, and each **`Colorway`** composes **`SizeVariant`** sellable rows and **`ProductImage`** gallery assets (**F10**). **`PaymentProvider`** is an **abstraction**; **`MockPaymentProvider`** implements mock lifecycle (FR-030–034, NFR-MNT-002). **`CheckoutService`** and **`ReservationService`** coordinate **`reserveStock()`**, **`processMockPayment()`**, and reservation lifecycle per UC-03 and IC-01–IC-02.

Public methods are representative **application-layer** operations; attributes follow **private** encapsulation with accessors implied.

#### Design notes — `Product` & `Colorway` (§8.3, FR-011, FR-013, **F10**)

The **`Product`** class lists **private** fields aligned with the **post–F10a** catalog model: **`brand`** (via **`Brand`**), **`model`**, **`condition`**, **`description`**, **`verificationStatus`**, and **`active`**. Per-sellable-SKU data (**`sku`**, display **`name`** for the colorway, **`basePrice`**) lives on **`Colorway`**, which is **essential** for **FR-011 (Product Details)** — customers see brand, model, and the selected colorway’s metadata and imagery on the detail view. **`ProductImage`** rows **foreign-key to `Colorway`**, so each gallery is scoped to a purchasable offer. Together, **`brand`**, **`model`**, and colorway **`name`** support **catalog discovery** under **FR-013** (filtering and keyword behavior can index these fields alongside price and availability on variants).

#### Design notes — `Address` (FR-005, checkout)

The **`Address`** entity models **multiple saved shipping locations** per **`User`** (**1:N**). Fields **`label`**, **`recipientName`**, **`phoneNumber`**, **`streetAddress`**, **`barangay`**, **`city`**, **`province`**, **`zipCode`**, and **`isDefault`** support the **`addresses`** table in `VaultKicks_Design_Technical_Docs.md`. **`Order`** references a **specific `Address`** via association (`shipsTo`) so fulfillment uses the chosen address row, not only the user identity.

**Design notes — Guest / Unregistered User (FR-017, FR-020a)**  
A `GuestSession` is a lightweight, transient (non-persisted) object that represents an unauthenticated visitor. It carries no `id`, `createdAt`, or `updatedAt` fields because it is never written to the database. `GuestSession` has a dependency on `Product`, `Colorway`, `SizeVariant`, and `Cart` for read-only browsing. When a guest attempts to add to cart, `CartService` (or the UI layer) checks authentication state and raises an `AuthRequiredException`, directing the user to registration or login (FR-020a). No cart row is created for a guest.

### 1.2 PlantUML — class diagrams

#### Domain entities (catalog **F10** + aggregates)

![Class diagram — domain entities](docs/uml/rendered/class_entities.png)

Source: [`docs/uml/class_entities.puml`](docs/uml/class_entities.puml)

#### Application services & payment abstraction

![Class diagram — services](docs/uml/rendered/class_services.png)

Source: [`docs/uml/class_services.puml`](docs/uml/class_services.puml)

---

## 2. Activity model — checkout with temporary reservation (UC-03)

### 2.1 Technical narrative

Before checkout is reachable, the system enforces an **auth gate** at the add-to-cart step: guest users who click "Add to Cart" are shown a registration/login prompt (FR-020a) and no cart row or reservation is created until they authenticate. This **activity-oriented workflow** implements **UC-03** and aligns with **SF-01**. The customer **Proceed to Checkout** triggers **line-level stock validation** and a **decision** on availability (**BR-01**, **IC-03**). On success, a **transactional reservation** runs (**FR-022**, **FR-024**, **IC-01**). An **`Order`** in **`PENDING_PAYMENT`** is created before **mock payment** (**FR-032**). The **mock outcome** branches **`SUCCESS`**, **`FAILED`**, and **`PENDING`/timeout** (reservation TTL per **FR-023**, **IC-02**). On **`SUCCESS`**, stock is finalized and the order moves toward **paid** fulfillment; **order confirmation**, **audit**, and **order confirmation email** are shown as **parallel** activities (email is **async** per **FR-065** / **BR-06** — business commit is not rolled back if mail fails). **`FAILED`** or **timeout** releases the reservation (**FR-025**) and cancels or leaves the order unconfirmed per policy.

### 2.2 PlantUML — activity diagram (UC-03)

![Activity diagram — checkout (UC-03)](docs/uml/rendered/activity_checkout.png)

Source: [`docs/uml/activity_checkout.puml`](docs/uml/activity_checkout.puml)

---

## 3. State transition models

### 3.1 Order entity — technical narrative

**`Order.status`** follows **FR-041** and **FR-042**. **`PENDING_PAYMENT`** transitions to **`PAID`** only when mock payment succeeds (**BR-04**, **IC-04**). **`CANCELLED`** is reachable from **`PENDING_PAYMENT`** (failure, timeout, user cancel) and from **`PAID`** / **`PACKED`** only **before shipment** (**BR-05**, **IC-05**). **`SHIPPED`** and **`DELIVERED`** do **not** transition to **`CANCELLED`** in this model. Fulfillment progresses **`PAID` → `PACKED` → `SHIPPED` → `DELIVERED`** (admin/system actions per FR-043). Guest users never reach this state machine — an `Order` is only created for authenticated `Customer` accounts after the add-to-cart auth gate (FR-020a) and a successful reservation.

### 3.2 PlantUML — state diagram (`Order`)

![State diagram — Order](docs/uml/rendered/state_order.png)

Source: [`docs/uml/state_order.puml`](docs/uml/state_order.puml)

### 3.3 InventoryReservation entity — technical narrative

**`InventoryReservation.status`** starts **`ACTIVE`** when the lock is placed (**FR-022**). From **`ACTIVE`**, exactly one terminal path applies: **`CONSUMED`** when payment succeeds and stock is committed; **`RELEASED`** on cancel, mock **`FAILED`**, or explicit release (**FR-025**); **`EXPIRED`** when **`expires_at`** passes without completion (**FR-023**, **IC-02**). Terminal states do not transition further in the baseline model. Reservations are only created for authenticated users; the guest add-to-cart auth gate (FR-020a) ensures no reservation attempt is ever made for an unauthenticated session.

### 3.4 PlantUML — state diagram (`InventoryReservation`)

![State diagram — InventoryReservation](docs/uml/rendered/state_reservation.png)

Source: [`docs/uml/state_reservation.puml`](docs/uml/state_reservation.puml)

---

## 4. Rendering notes

- **VS Code / Cursor:** Install the PlantUML extension and open each `docs/uml/*.puml` file (or use **Alt+D**) to preview; export PNGs into `docs/uml/rendered/` using the same basename as the source (e.g. `class_entities.png`).
- **`Product` / F10:** The entity diagram shows **`Product` → `Colorway` → `SizeVariant`** and **`ProductImage` → `Colorway`**.
- **`GuestSession`:** Non-persisted transient class — no `id`, `createdAt`, or `updatedAt` fields. Dashed dependency arrows (`..>`) to `Product`, `Colorway`, `SizeVariant`, and `Cart` reflect read-only browsing access and the blocked add-to-cart path.
- **Class diagram size:** Domain entities and services are **split across two `.puml` files** to keep layouts legible with orthogonal routing.
- **Traceability:** Class names align with the technical **`addresses`** table / **`User`–`Address`–`Order`** associations; catalog tables map to **`products`**, **`colorways`**, **`size_variants`**, **`product_images`**, etc.

---

*Vault Kicks — UML models v1 — aligned with SRS and Requirements §8.*
