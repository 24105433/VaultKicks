# Vault Kicks — Technical Design Artifacts

**Project:** Vault Kicks — Online Sneaker Shop with Mock Payment System  
**Purpose:** Design defense — DFD (Levels 0–2), ERD, 3-tier/MVC architecture, and UML class diagram  
**Source:** `Requirements.md` (FR/NFR, Data Dictionary, Business Rules)

---

## 1. Data Flow Diagram (DFD) Design

### 1.1 Level 0 — Context Diagram

External entities interact with the **Vault Kicks System**. Third-party channels used by the application (**SMTP / mail provider** for Spring Mail, **Mock Payment** boundary) are shown as external processes so data flows are explicit for defense.

**Legend:** External entities use the `<<external>>` stereotype in the PlantUML component mapping; the central component is the system boundary.

![DFD Level 0 — context](docs/uml/rendered/dfd_l0_context.png)

Source: [`docs/uml/dfd_l0_context.puml`](docs/uml/dfd_l0_context.puml)

**Narrative:** Customers and Admins exchange business data with the system. Mock payment messages flow between the system and the mock gateway; outbound notifications flow to the mail provider without blocking core transactions (BR-06, FR-065).

---

### 1.2 Level 1 — Major Processes (Decomposition of Vault Kicks)

Five major processes align with **FR** groupings and **NFR-MNT-001** modular boundaries. Data stores follow the Data Dictionary (§8); **D2** explicitly includes **`colorways`** after **F10a**.

![DFD Level 1 — major processes](docs/uml/rendered/dfd_l1_processes.png)

Source: [`docs/uml/dfd_l1_processes.puml`](docs/uml/dfd_l1_processes.puml)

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

Decomposition of **Process 3** focusing on **atomic stock validation**, **temporary locks**, **timeout**, and **release** (BR-01–BR-03, IC-01–IC-02). **`size_variants`** are reached through **`colorways`** (**F10**).

![DFD Level 2 — checkout & reservation](docs/uml/rendered/dfd_l2_checkout.png)

Source: [`docs/uml/dfd_l2_checkout.puml`](docs/uml/dfd_l2_checkout.puml)

**Behavior summary (defense talking points)**

| Sub-process | FR | Mechanism |
|-------------|-----|-----------|
| **3.1** | FR-020 | CRUD cart lines; enforce purchasable products (BR-01). |
| **3.2** | FR-021 | Subtotal, shipping fee, grand total from snapshots and rules. |
| **3.3** | FR-022, FR-024 | **Single transaction:** re-check `stock_on_hand` vs committed + active reservations; insert **`reservations`** rows (logical **InventoryReservation**); **IC-01** invariant. |
| **3.4** | FR-023 | `expires_at = now() + TTL`; status `ACTIVE`; associate `order_id` when order exists (BR-02). |
| **3.5** | FR-025 | On cancel, mock `FAILED`, or expiry: set reservation `RELEASED`/`EXPIRED`, restore availability for other buyers (BR-03). |

---

## 2. ERD Design (Database Layer)

PlantUML `entity` diagram with PK/FK markers and crow's-foot cardinality. **M:N** between **orders** and **size_variants** is resolved through **order_items** (and cart flow uses **cart_items** similarly).

**`products` + `colorways` (F10a):** The **`products`** row holds **model-level** metadata (**`brand_id`**, **`model`**, **`condition`**, **`description`**, **`verification_status`**, **`active`**, timestamps). Sellable SKU identity (**`sku`**), customer-facing **colorway `name`**, and **`base_price`** moved to **`colorways`**, each linked **N:1** to a parent product. **`size_variants`** and **`product_images`** now **FK `colorway_id`**, not `product_id`.

**Cardinality reference**

| Relationship | Cardinality |
|--------------|-------------|
| users → addresses | 1 : N (FR-005: multiple shipping addresses per user) |
| users → carts | 1 : 1 |
| carts → cart_items | 1 : N |
| cart_items → size_variants | N : 1 |
| brands → products | 1 : N |
| products → colorways | 1 : N (**F10a**) |
| colorways → size_variants | 1 : N |
| colorways → product_images | 1 : N |
| users → orders | 1 : N |
| orders → order_items | 1 : N |
| order_items → size_variants | N : 1 |
| orders ↔ size_variants (logical M:N) | **via order_items** |
| orders → shipments | 1 : 0..1 (shipment created when fulfillment starts) |
| orders → payments | 1 : N |
| products → authenticity_reviews | 1 : N |

![ERD — full schema (F10 colorways)](docs/uml/rendered/erd.png)

Source: [`docs/uml/erd.puml`](docs/uml/erd.puml)

**FK summary**

| Child entity | Foreign key(s) |
|--------------|----------------|
| addresses | user_id → users.id |
| carts | user_id → users.id |
| cart_items | cart_id → carts.id; size_variant_id → size_variants.id |
| brands | *(root table)* |
| products | brand_id → brands.id |
| colorways | product_id → products.id (**F10a**) |
| product_images | colorway_id → colorways.id (**F10a**) |
| size_variants | colorway_id → colorways.id (**F10a**) |
| authenticity_reviews | product_id → products.id; reviewer_user_id → users.id |
| reservations | size_variant_id → size_variants.id; order_id → orders.id |
| orders | user_id → users.id |
| order_items | order_id → orders.id; size_variant_id → size_variants.id |
| payments | order_id → orders.id |
| shipments | order_id → orders.id |
| notification_logs | user_id → users.id; order_id → orders.id (nullable) |
| audit_logs | actor_user_id → users.id (nullable) |

### Data Dictionary — `addresses` table

This table persists **saved shipping locations** for a **Vault Kicks** account. It aligns with the UML **`Address`** class (`VaultKicks_UML_Models.md`) and **FR-005** (multiple addresses per customer). Orders reference shipping context via **`shipping_address_snapshot`** and/or profile **`addresses`** depending on checkout UX; the UML still models an **`Order` → `Address`** association for defense of ship-to semantics.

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

High-level view: **Client** (React SPA), **Application** (Spring Boot MVC + domain services), **PostgreSQL**; **Email** (Spring Mail → SMTP) and **Mock Payment Service** as external components connected to the application layer.

![Three-tier architecture](docs/uml/rendered/architecture_3tier.png)

Source: [`docs/uml/architecture_3tier.puml`](docs/uml/architecture_3tier.puml)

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

The canonical **class model** is defined in **`VaultKicks_UML_Models.md` §1.2** and rendered in **`docs/uml/`** (domain entities + application services, **F10** catalog decomposition, **no `BaseEntity`**, inlined audit keys). The former duplicate diagram in this section that introduced **`BaseEntity`** is **retired** to remove the contradiction with §1.1 of the UML models document.

![Class diagram — domain entities](docs/uml/rendered/class_entities.png)

Source: [`docs/uml/class_entities.puml`](docs/uml/class_entities.puml)

![Class diagram — services](docs/uml/rendered/class_services.png)

Source: [`docs/uml/class_services.puml`](docs/uml/class_services.puml)

**Design notes**

- **Encapsulation:** Entity fields are private; persistence and business rules stay inside aggregates/services as appropriate for your chosen pattern (anemic entities + rich services vs DDD — diagrams show common Spring style).
- **No shared `BaseEntity` in UML:** Each entity lists `id`, `createdAt`, and `updatedAt` explicitly (see `VaultKicks_UML_Models.md` §1.1).
- **`User` and `Address` (FR-005):** A customer maintains **many** saved **`Address`** rows; **`Order`** references **one** **`Address`** for shipping semantics in the object model (see also §2 `addresses` / `orders` notes).
- **Abstraction:** `PaymentProvider` allows swapping **MockPaymentProvider** for a real gateway later (NFR-MNT-002).
- **Methods:** `reserveStock()` maps to FR-022/FR-024; `processMockPayment()` to FR-030–032; `verifyAuthenticity()` to FR-053–054 and admin verification flow.
- **F10 catalog:** **`Colorway`** carries **`sku`**, **`name`**, and **`basePrice`**; **`ProductImage`** attaches to **`Colorway`**; **`SizeVariant`** belongs to **`Colorway`**.

---

## 5. Traceability (Quick Reference)

| Artifact | Requirements coverage |
|----------|------------------------|
| DFD L0 | Actors + external mail/payment channels |
| DFD L1 | Five process areas + shared data stores; Process 2 spans FR-010–016 (including **FR-016** logo on all pages) |
| DFD L2 | FR-020–025, BR-01–BR-03, IC-01–IC-02 |
| ERD | Data Dictionary §8, relationship map §9; **`addresses`** + **`colorways`** (F10a) + revised variant/image FKs (see §2) |
| Architecture | NFR modularization, Spring MVC, PostgreSQL, FR-060, FR-030; presentation tier implements **FR-016** (shared layout with Vault Kicks logo) |
| Client / shared layout | **FR-016** — Vault Kicks logo on every customer and admin page |
| UML | Encapsulation, **no `BaseEntity` in UML** (timestamps inlined per `VaultKicks_UML_Models.md` §1.1), **`PaymentProvider`**, key service methods; **`Product` / `Colorway` / `SizeVariant`** map to **FR-011** / **FR-013** after **F10**; **`Address`** + **`User` 1:N** + **`Order` → `Address`** align with **FR-005** (see `docs/uml/class_entities.puml`) |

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

*Diagrams are authored in [PlantUML](https://plantuml.com/) under `docs/uml/` and exported to `docs/uml/rendered/` for embedding in this document.*
