# Software Design Document (SWDD)

| Field | Value |
|--------|--------|
| **Project** | Vault Kicks — Online Sneaker Shop |
| **Version** | 1.0 |
| **Date** | May 19, 2026 |
| **Related SRS** | `IEEE_SRS_VaultKicks_V1.md` (audited branch `docs/srs-audit-pre-defense`) |
| **Team** | Team 3 — Scarlet Christine I. Ramirez, Marianito M. Roble, Hiroki Joshua R. Nagata, Clark Ashton D. Barcenilla |
| **Institution** | University of San Carlos (USC) — Computer Engineering |

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [System Overview](#2-system-overview)
3. [System Architecture](#3-system-architecture)
4. [Data Design](#4-data-design)
5. [Component Design](#5-component-design)
6. [Human Interface Design](#6-human-interface-design)
7. [Requirements Matrix](#7-requirements-matrix)

---

# 1. Introduction

## 1.1 Purpose

This Software Design Document (SWDD) describes **how** Vault Kicks is structured and implemented. It complements the SRS (`IEEE_SRS_VaultKicks_V1.md`) by documenting architecture, persistence, major components, UI routes, and traceability from implemented functional requirements to code. It is intended for defense reviewers, maintainers, and testers validating that the build matches the audited requirements baseline.

## 1.2 Scope

The SWDD covers the **shipped capstone build**: a React SPA, Spring Boot modular monolith, and MySQL database with Flyway migrations. It reflects **deferred** scope documented in SRS §5.3 (post-payment fulfillment, general audit logs, customer support, marketplace-style FR-015). Out of scope: real payment processors, multi-tenant marketplace sellers, and production SMTP hardening unless noted.

## 1.3 Overview

Vault Kicks is a three-tier web application. Customers browse a **single-stakeholder, admin-verified** catalog, manage a cart, check out with **stock reservations** and **mock payment**, and view order history. Admins manage products (including colorways and brands), verify authenticity, and view orders. Session-based security gates customer and admin APIs.

## 1.4 Reference Material

| Document | Location |
|----------|----------|
| Software Requirements Specification (patched) | `IEEE_SRS_VaultKicks_V1.md` |
| Known issues and roadmap | `KNOWN_ISSUES.md` |
| DFD Level 0 (context) | `docs/uml/dfd_l0_context.puml` |
| Order state diagram | `docs/uml/state_order.puml` |
| Service layer (conceptual) | `docs/uml/class_services.puml` |

## 1.5 Definitions

| Term | Definition |
|------|------------|
| **Colorway** | Sellable variant of a product (SKU, price, images, size variants); see SRS Appendix A.5. |
| **Reservation** | Time-bounded stock hold during checkout (`reservations` table). |
| **Mock payment** | In-process payment simulation (`MockPaymentService`); terminal states `SUCCEEDED` / `FAILED`. |
| **Idempotency key** | Client UUID on `POST /api/checkout/initiate`; stored on `orders.idempotency_key` (IC-06). |
| **Authentic Verified** | `verification_status = AUTHENTIC_VERIFIED`; required for purchase (FR-055). |
| **Geographic shipping** | Cebu-only policy (FR-080–083) implemented in `ShippingFeeCalculator`. |

*Full glossary: SRS §1.4.*

---

# 2. System Overview

Vault Kicks is an online sneaker shop for a capstone demonstration. The storefront lets authenticated customers complete a purchase path from catalog to mock payment without external payment APIs. Administrators gate catalog quality through a verification workflow before products appear in the public catalog.

The system emphasizes **inventory correctness** (pessimistic locking, reservations, committed quantity), **honest requirement traceability** (SRS §5.3 lists deferred fulfillment and support features), and **modular backend packages** so auth, catalog, cart, checkout, and notifications can evolve independently. See SRS §1.2 for stakeholder scope and assumptions (mock payment, human verification, free-tier hosting).

---

# 3. System Architecture

## 3.1 Architectural Design

Vault Kicks uses a **classic three-tier** layout:

| Tier | Technology | Responsibility |
|------|------------|----------------|
| **Presentation** | React 18 + Vite SPA | Routing, forms, cart/checkout UX, admin UI (FR-016 branding via shared layout). |
| **Application** | Spring Boot 3.3, Java 17 | REST APIs, validation, transactions, Spring Security sessions, mail integration. |
| **Data** | MySQL 8, Flyway | Persistent entities; schema owned by `src/main/resources/db/migration/V*.sql`. |

**External logical components** (in-process or configured):

- **Mock Payment Service** — `MockPaymentService` (no external PSP).
- **Email Notification Service** — `EmailNotificationService` + Spring Mail (`vaultkicks.mail.enabled`).

*Diagram:* See `docs/uml/dfd_l0_context.puml`.

## 3.2 Decomposition

Backend packages under `com.vaultkicks`:

| Package | Responsibility | Key controllers |
|---------|----------------|-----------------|
| `auth` | Registration, profile, password; integrates welcome email | `AuthController` |
| `address` | Customer address book (FR-005) | `AddressController` |
| `catalog` | Public catalog read; IC-03 verified-only listing | `CatalogController` |
| `catalog` (admin) | Product/colorway CRUD, verification, brands | `AdminCatalogController`, `AdminColorwayController`, `AdminBrandController` |
| `cart` | User-scoped cart | `CartController` |
| `orders` | Checkout, mock pay, order history, shipping quote | `CheckoutController`, `OrderController`, `AdminOrderController` |
| `notification` | Async email + `notification_logs` | (invoked from `AuthService`, `CheckoutService`) |
| `admin` | Health/ping | `AdminPingController` |
| `common` | Security, enums, exceptions, config | `SecurityConfig`, `GlobalExceptionHandler` |

Frontend structure:

| Area | Path | Role |
|------|------|------|
| Pages | `frontend/src/pages/` | Route-level screens |
| Components | `frontend/src/components/` | Reusable UI (navbar, product card, admin forms) |
| API client | `frontend/src/api/` | Fetch wrappers for REST |
| State | `frontend/src/stores/` | Zustand (`authStore`, `cartStore`, `checkoutStore`) |

## 3.3 Design Rationale

| Decision | Rationale | SRS / NFR |
|----------|-----------|-----------|
| **Session-based auth (not JWT)** | Form login + `JSESSIONID` fits Spring Security defaults and capstone demo; avoids token refresh complexity on SPA. Cookie flags configured in `application-dev.yml` / `application-prod.yml`. | NFR-MNT-001 |
| **Flyway forward-only migrations** | Schema truth in versioned SQL; Hibernate `ddl-auto: validate` prevents drift. | Data integrity |
| **Modular monolith** | Single deployable unit with package boundaries (auth, catalog, orders, …) — appropriate for capstone scale vs microservices operational cost. | NFR-MNT-001 |
| **Mock payment abstraction** | `MockPaymentService` isolates random success/failure; replaceable with a real gateway later without rewriting `CheckoutService` orchestration. | NFR-MNT-002, ASSUMP-001 |
| **Idempotency on order creation** | `orders.idempotency_key` prevents duplicate orders on browser retry; mock pay is synchronous so dedup at payment callback is unnecessary. | IC-06 (SRS rationale) |
| **Colorways (F10a)** | Normalizes SKU/pricing/images per color; `size_variants` hang off `colorways` not `products`. | Appendix A |

---

# 4. Data Design

## 4.1 Data Description

The persistent model supports RBAC users, a brand-normalized catalog with **colorways** and size-level stock, user carts, checkout **reservations**, orders with **shipping snapshots** and geographic fee fields, mock **payments**, customer **addresses**, **authenticity reviews**, and **notification logs**. Deferred entities (`shipments`, `audit_logs`) are specified in SRS §5.3 only.

**Migration sequence:** V1 users → V2 sessions → V3 catalog → V4 seed → V5 cart → V6 orders → V7 address snapshot → V8 addresses → V9 brands → V10 colorways → V11 notification_logs + order geography.

## 4.2 Data Dictionary

*Authoritative field-level definitions: **SRS Appendix A** (A.1–A.17). Summary of implemented tables:*

| Table | Purpose |
|-------|---------|
| `users` | Accounts (CUSTOMER / ADMIN) |
| `addresses` | Address book |
| `brands` | Brand master |
| `products` | Model-level product; verification status |
| `colorways` | Sellable SKU/price per product |
| `product_images` | Images per colorway |
| `size_variants` | Stock, committed_qty, size label |
| `authenticity_reviews` | Admin verification history |
| `carts`, `cart_items` | Shopping cart |
| `reservations` | Checkout stock locks |
| `orders`, `order_items` | Purchase aggregate |
| `payments` | Mock payment attempts |
| `notification_logs` | Email send audit |

**Relationship summary** (see SRS A.17): `products` 1—* `colorways` 1—* `size_variants`; `users` 1—* `addresses`, `orders`; `orders` 1—* `reservations`, `payments`, `order_items`.

---

# 5. Component Design

## 5.1 AuthService

**Path:** `src/main/java/com/vaultkicks/auth/service/AuthService.java`

**Responsibility:** Customer registration and profile maintenance.

**Key behavior:** `register()` hashes passwords (BCrypt), forces `UserRole.CUSTOMER`, schedules welcome email after commit (FR-061). `updateProfile()` / `changePassword()` for account settings (FR-003, FR-004).

**Rules enforced:** FR-002, NFR-SEC-001; no role escalation from registration payload.

## 5.2 CatalogService

**Path:** `src/main/java/com/vaultkicks/catalog/service/CatalogService.java`

**Responsibility:** Public catalog listing, search, filter, and product detail.

**Key behavior:** JPA Specifications restrict listings to `AUTHENTIC_VERIFIED` + active products with sellable colorways (IC-03). `getPublicById()` returns 404 for non-verified products.

**Rules enforced:** FR-010–014, FR-017, FR-055, IC-03.

## 5.3 CartService

**Path:** `src/main/java/com/vaultkicks/cart/service/CartService.java`

**Responsibility:** Per-user cart CRUD.

**Key behavior:** `addItem()` rejects non-purchasable variants; merges quantities on duplicate variant; enforces max quantity per line.

**Rules enforced:** FR-020, FR-055, BR-01.

## 5.4 CheckoutService

**Path:** `src/main/java/com/vaultkicks/orders/service/CheckoutService.java`

**Responsibility:** Checkout orchestration — reservations, order creation, shipping quote, mock payment, cart cleanup.

**Key methods:** `initiateCheckout()` (idempotent on `Idempotency-Key` header), `quoteShipping()`, `payOrder()`.

**Rules enforced:** FR-021–025, FR-032–034, FR-080–083, IC-01, IC-04, IC-06, BR-02–04; uses `SizeVariantRepository.findByIdForUpdate()` and `ShippingFeeCalculator`.

## 5.5 OrderService

**Path:** `src/main/java/com/vaultkicks/orders/service/OrderService.java`

**Responsibility:** Read-only order history and detail for customers.

**Key behavior:** Paginated `getOrders()`, `getOrder()` with ownership check (404 for other users' orders).

**Rules enforced:** FR-040.

## 5.6 MockPaymentService

**Path:** `src/main/java/com/vaultkicks/orders/service/MockPaymentService.java`

**Responsibility:** Simulated charge with configurable `success-rate` / optional seed.

**Key behavior:** `charge()` returns success with `mock_transaction_id` or failure code; no external network I/O.

**Rules enforced:** FR-030–031, FR-033, ASSUMP-001.

## 5.7 AdminCatalogService

**Path:** `src/main/java/com/vaultkicks/catalog/service/AdminCatalogService.java`

**Responsibility:** Admin product lifecycle and authenticity decisions.

**Key behavior:** Create/update/archive products; `verifyProduct()` / `rejectProduct()` write `authenticity_reviews` and set `verification_status`.

**Rules enforced:** FR-050–052, FR-054–055; `@PreAuthorize("hasRole('ADMIN')")` on service class.

## 5.8 EmailNotificationService

**Path:** `src/main/java/com/vaultkicks/notification/service/EmailNotificationService.java`

**Responsibility:** Welcome and order-confirmation email; persists `notification_logs`.

**Key behavior:** `@Async` send; when `vaultkicks.mail.enabled=false`, skips SMTP but records SENT for local dev (FR-065 non-blocking).

**Rules enforced:** FR-060–062, FR-064, BR-06.

---

# 6. Human Interface Design

## 6.1 Overview

The customer SPA uses a shared `AppLayout` (navbar with logo, footer). Admin uses `AdminLayout` under `/admin`. Authentication gates `/cart`, `/checkout`, `/orders`, `/profile`, and all `/admin/*` routes via `authStore` and backend session cookies.

### Route map

| Route | Page | Actor |
|-------|------|-------|
| `/` | Home | Guest / Customer |
| `/catalog` | Catalog listing | Guest / Customer |
| `/products/:id` | Product detail (colorways, sizes) | Guest / Customer |
| `/login`, `/register` | Auth | Guest |
| `/cart` | Cart | Customer |
| `/checkout` | Checkout (address, quote, pay) | Customer |
| `/orders`, `/orders/:orderId` | Order history / detail | Customer |
| `/profile` | Account, addresses, password | Customer |
| `/how-it-works`, `/terms`, `/contact` | Static info | Guest |
| `/admin/products` (+ new, edit) | Admin catalog | Admin |
| `/admin/orders`, `/admin/orders/:id` | Admin orders | Admin |

## 6.2 Screen Images

*Screen images are provided in the defense slide deck and live demo; this document focuses on textual UI design.*

## 6.3 Screen Objects and Actions

| Page | Key actions |
|------|-------------|
| **Catalog** | Search, brand/price filters, sort; navigate to product; stock pill on cards (FR-010). |
| **Product detail** | Select colorway/size; Add to Cart; Buy Now → `/checkout?mode=buynow`; guest → login with return URL (FR-020a). |
| **Cart** | Update quantity, remove lines, proceed to checkout (FR-020). |
| **Checkout** | Select saved address, live shipping quote, Place Order (idempotency key), mock pay result (FR-021–025, FR-080–083). |
| **Orders** | List/filter statuses; open detail; resume PENDING_PAYMENT; placed banner (FR-040–041). |
| **Profile** | Edit name/phone; manage addresses (default); change password (FR-004–005). |
| **Admin products** | Search; create/edit product; colorway tabs; verify/reject (FR-050–055). |
| **Admin orders** | List/filter; view detail (read-only fulfillment — Phase 12 deferred per SRS §5.3.1). |

---

# 7. Requirements Matrix

*Maps **implemented** functional requirements to primary components. Deferred items: SRS §5.3.*

| FR-ID | Implementing component(s) / path(s) |
|-------|-------------------------------------|
| FR-001 | `SecurityConfig.java`, `UserRole.java`, `AppUserDetailsService.java` |
| FR-002 | `RegisterRequest.java`, `AuthService.register()`, `RegisterPage.jsx` |
| FR-003 | `AuthController.java`, `authStore.js`, `LoginPage.jsx` |
| FR-004 | `AuthService.updateProfile()`, `ProfilePage.jsx` |
| FR-005 | `AddressService.java`, `AddressController.java`, `AddressesSection.jsx` |
| FR-006 | `SecurityConfig.java` (`/api/admin/**`), `AdminLayout.jsx` |
| FR-010 | `CatalogService.java`, `ProductCard.jsx`, `CatalogPage.jsx` |
| FR-011 | `CatalogService.getPublicById()`, `ProductDetailPage.jsx` |
| FR-012 | `CatalogController` (`q`), `CatalogPage.jsx` |
| FR-013 | `CatalogService.buildSpecification()`, `CatalogPage.jsx` (brand/price/sort; size/availability not implemented) |
| FR-014 | `ProductDetailResponse`, `ProductDetailPage.jsx` |
| FR-015 | Single-stakeholder catalog policy — `CatalogService` IC-03, SRS narrative §3.2.2 |
| FR-016 | `AppBrandLink.jsx`, `AppLayout.jsx`, `AdminLayout.jsx` |
| FR-017 | `SecurityConfig` permitAll `/api/catalog/**`, public routes |
| FR-020 | `CartService.java`, `CartController.java`, `CartPage.jsx` |
| FR-020a | `ProductDetailPage.jsx` (login redirect + `location.state`) |
| FR-021 | `CheckoutService`, `ShippingFeeCalculator`, `CheckoutPage.jsx` |
| FR-022 | `CheckoutService.initiateCheckout()`, `Reservation` entity |
| FR-023 | `CheckoutService` (`RESERVATION_TTL_MINUTES = 15`) |
| FR-024 | `SizeVariantRepository.findByIdForUpdate()`, `CheckoutService` |
| FR-025 | `CheckoutService.payOrder()` failure/expiry paths |
| FR-030 | `MockPaymentService.java` |
| FR-031 | `PaymentStatus.java`, `Payment` entity |
| FR-032 | `CheckoutService.payOrder()` |
| FR-033 | `application.yml` `vaultkicks.payment.mock.success-rate` |
| FR-034 | `OrderDetailPage.jsx`, `CheckoutSuccessPage.jsx`, `OrderService` |
| FR-040 | `OrderController.java`, `OrdersPage.jsx` |
| FR-041 | `OrderStatus.java`, `OrderStatusPill.jsx` |
| FR-050 | `AdminCatalogService.java`, admin product pages |
| FR-051 | `AdminCatalogService` pricing/colorway (no promotional discounts) |
| FR-052 | `CatalogService` sellable filter; cart/checkout guards |
| FR-053 | `AdminProductsPage.jsx` verification tabs |
| FR-054 | `AdminCatalogService.verifyProduct()` / `rejectProduct()` |
| FR-055 | IC-03 layers: `CatalogService`, `CartService`, `CheckoutService` |
| FR-060 | `pom.xml` spring-boot-starter-mail, `application.yml` |
| FR-061 | `AuthService` → `EmailNotificationService.sendWelcomeEmail()` |
| FR-062 | `CheckoutService` → `EmailNotificationService.sendOrderConfirmationEmail()` |
| FR-064 | `EmailNotificationService` parameterized bodies |
| FR-065 | `notification_logs`, `@Async` (retry deferred per SRS) |
| FR-080–083 | `ShippingFeeCalculator.java`, `CheckoutService.quoteShipping()` |

### Deferred — not in matrix

| FR-ID / item | SRS reference |
|--------------|---------------|
| FR-042–044, FR-063 | §5.3.1 Shipment fulfillment |
| FR-051 (discounts) | Partial — pricing only |
| FR-070–071 | §5.3.3 Customer support |
| IC-05, IC-07 | §5.3.1 / §5.3.2 |
| UC-04, UC-05, SF-02 | §5.3.1 |

---

*End of IEEE_SWDD_VaultKicks_V1.md*
