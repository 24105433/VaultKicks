# Software Requirements Specification (SRS)

**IEEE Std 830–style structure**

| Field | Value |
|--------|--------|
| **Project** | Vault Kicks — Online Sneaker Shop |
| **Version** | 1.0 |
| **Date** | March 4, 2026 |
| **Instructor / TA** | Engr. Thairell C. Imperial |
| **Team** | Team 3 — Scarlet Christine I. Ramirez, Marianito M. Roble, Hiroki Joshua R. Nagata, Clark Ashton D. Barcenilla |
| **Institution** | University of San Carlos (USC) — Computer Engineering |

---

## Table of Contents

1. [Introduction](#1-introduction)  
   1.1 [Document Purpose](#11-document-purpose)  
   1.2 [Product Scope](#12-product-scope)  
   1.3 [Intended Audience](#13-intended-audience)  
   1.4 [Definitions](#14-definitions)  
2. [Overall Description](#2-overall-description)  
   2.1 [Product Overview](#21-product-overview)  
   2.2 [Product Functionality](#22-product-functionality)  
   2.3 [Design and Implementation Constraints](#23-design-and-implementation-constraints)  
   2.4 [Assumptions](#24-assumptions)  
3. [Specific Requirements](#3-specific-requirements)  
   3.1 [External Interface Requirements](#31-external-interface-requirements)  
   3.2 [Functional Requirements](#32-functional-requirements)  
   3.3 [Use Case Model](#33-use-case-model)  
4. [Other Non-Functional Requirements](#4-other-non-functional-requirements)  
   4.1 [Performance](#41-performance)  
   4.2 [Safety and Security](#42-safety-and-security)  
   4.3 [Software Quality Attributes](#43-software-quality-attributes)  
5. [Other Requirements](#5-other-requirements)  
6. [Appendices](#6-appendices)  
   [Appendix A — Data Dictionary](#appendix-a--data-dictionary)  
   [Appendix B — Group Log](#appendix-b--group-log)

---

# 1. Introduction

## 1.1 Document Purpose

This Software Requirements Specification (SRS) exists to provide a **single authoritative, stakeholder-reviewed description** of what the **Vault Kicks** system shall do and under what constraints it shall operate. It is intended to:

- Establish **functional** and **non-functional** requirements for implementation (Spring Boot backend, web client, MySQL persistence).
- Support **design**, **construction**, **testing**, and **acceptance** for the academic project scope (online sneaker shop with **mock payment** and **email notifications**).
- Align development with **business rules**, **integrity constraints**, and the **data dictionary** used for database design and defense.
- Serve as a baseline for **traceability** between requirements, architecture (three-tier, MVC), and verification activities.

This document consolidates material from the project **Requirements** baseline and **VaultKicks_Design_Technical_Docs** (DFD Level 1 process decomposition, architecture narrative).

---

## 1.2 Product Scope

**Vault Kicks** is a **web-based online sneaker shop** that allows customers to browse an authenticity-gated catalog, manage a shopping cart, and complete checkout with **temporary inventory reservations** and a **mock payment gateway** (no real financial institutions or live card/bank APIs). Administrators manage inventory, verify product authenticity before listing for purchase, update order fulfillment (including shipping metadata), and operate within role-based access control.

**In scope for this phase:**

- Customer and admin accounts, profiles, and address management.
- Product catalog, search, filters, size-level stock display, and **Vault Kicks** branding (logo on all pages).
- Cart, checkout, **atomic stock validation**, **reservation locks**, configurable **reservation timeout**, and **reservation release** on cancel, failure, or expiry.
- **Mock payment** lifecycle (`PENDING`, `SUCCESS`, `FAILED`), receipt/confirmation on success, and integration hooks for demonstration/testing.
- Order history, order status tracking, cancellation rules, shipment updates, and audit logging.
- **Email notifications** (Spring Mail) for registration, order confirmation, and shipping updates, with non-blocking failure handling.
- Optional **customer support** flows (issue reporting, return/refund requests) as specified in the functional baseline.

**Out of scope / explicit non-goals:**

- Real payment processing (e.g., GCash, card networks, bank APIs) — **ASSUMP-001**.
- Automated AI-based sneaker authenticity verification — **ASSUMP-002**; verification is **human admin–led**.

---

## 1.3 Intended Audience

| Audience | Use of this SRS |
|----------|------------------|
| **Developers** | Implement features, APIs, persistence, and integrations per FR/NFR; respect BR/IC and data dictionary. |
| **Testers** | Derive test cases, acceptance criteria, and regression scope from functional and non-functional requirements. |
| **USC Faculty** | Review completeness, feasibility, and alignment with course outcomes (requirements analysis, architecture, quality attributes). |

**Role note:** In addition to authenticated **Customer** and **Admin** roles, the system recognizes an implicit **Guest (Unregistered User)** actor with read-only access to the public catalog and discovery features.

---

## 1.4 Definitions

Terms below support consistent reading of this SRS. **Entity and field definitions** appear in [Appendix A](#appendix-a--data-dictionary).

| Term | Definition |
|------|------------|
| **RBAC (Role-Based Access Control)** | Access control model where permissions derive from **roles**. Vault Kicks defines at least **Customer** and **Admin** (FR-001); admin-only modules require an authenticated admin (FR-006). |
| **Guest / Unregistered User** | A first-time or returning site visitor who has not created a Vault Kicks account or is not currently logged in. Guests may browse the catalog, view product details, search, and filter. They cannot add items to the cart; the system shall prompt them to register or log in when they attempt to do so. |
| **2MAD (Vault Kicks usage)** | **Two-role model, admin-driven (authenticity)** — shorthand for the combination of **two primary user roles** (Customer, Admin) and **admin-driven authenticity verification** before products become purchasable (FR-053–055; ASSUMP-002). *Note: This acronym is a project glossary convention; it is not a field in the data dictionary.* |
| **ACID** | **Atomicity, Consistency, Isolation, Durability** — properties expected of transactional operations. Inventory and order operations that affect stock shall be **ACID-compliant** where specified (NFR-DAT-001; NFR-PER-003). |
| **Mock Payment** | A **simulated** payment subsystem that imitates gateway states and callbacks **without** integrating real payment processors (FR-030–034; ASSUMP-001). |
| **Reservation / lock** | A time-bounded hold on **size-variant** quantity during checkout to reduce overselling (FR-022–025); governed by business rules BR-02, BR-03 and integrity constraints IC-01, IC-02. |
| **Authentic Verified** | Product verification state allowing **purchase** in the catalog; unverified products cannot be purchased (BR-01; FR-055). |
| **SMTP** | **Simple Mail Transfer Protocol** — outbound email channel used by Spring Mail to reach the configured mail provider (FR-060). |
| **HTTPS** | **HTTP Secure** — transport encryption for data in transit in deployment (NFR-SEC-003). |
| **BCrypt** | A strong one-way password hashing algorithm referenced for stored credentials (NFR-SEC-001). |

---

# 2. Overall Description

## 2.1 Product Overview

Vault Kicks follows a **three-tier architecture** aligned with the technical design baseline:

| Tier | Technology (baseline) | Responsibility |
|------|------------------------|------------------|
| **Presentation (client)** | **React** (SPA) and/or **Thymeleaf** (server-rendered views) | User interface: catalog, cart, checkout, account, admin modules; **FR-016** branding (logo on all pages). |
| **Application** | **Spring Boot** (Java), **MVC** (`@Controller` / `@RestController`), services by concern | Business logic, security, validation, transactions, integration with mock payment and mail. |
| **Data** | **MySQL** | Persistent storage per data dictionary (Appendix A); transactional stock and order integrity. |

**External components** (outside the core monolith boundary in design docs): **Mock Payment Service** (provider abstraction), **Email Notification Service** (Spring Boot Starter Mail → **SMTP** mail host).

---

## 2.2 Product Functionality

Functionality is summarized along **five major process areas** (DFD Level 1 in `VaultKicks_Design_Technical_Docs.md`):

| # | Process area | Summary |
|---|----------------|--------|
| **1** | **Identity Management** | Registration, login/logout, profile, address book, RBAC; FR-001–006. |
| **2** | **Catalog / Discovery** | Listing, product detail, search, filter/sort, size-level stock, authenticity badge visibility, **Vault Kicks logo on all pages**; browsing and discovery are available to **Guest** and **Customer** users without login; FR-010–017. |
| **3** | **Reservation / Checkout** | Cart, price computation (subtotal/shipping/total per **FR-021** and **§3.2.9**, **FR-080–083**), temporary reservations, timeout, atomic stock validation, release; add-to-cart and checkout require an authenticated **Customer** account, and guests are prompted to register/login before cart actions; FR-020, FR-020a, FR-021–025. |
| **4** | **Mock Payment** | Simulated gateway, payment states, trigger rules, test overrides, receipt; FR-030–034. |
| **5** | **Order Fulfillment** | Order history/status, cancellation, shipping metadata, audit; admin inventory, pricing, authenticity dashboard; FR-040–044, FR-050–055, plus email FR-060–065 in integration. |

*Email (FR-060–065), geographic shipping (FR-080–083), and support (FR-070–071) are specified in §3.2.*

---

## 2.3 Design and Implementation Constraints

- **Free-tier hosting (NFR-RES):** The system shall target **low memory** (e.g., ~512MB-class instances), **conservative CPU** use on request paths, **cold-start–aware** startup, **async** background work (e.g., email retries), **pooled** DB/mail connections with conservative limits, and **lite** logging/rotation (NFR-RES-001–006).
- **School-project scope:** No real payment rails; mock payment only (ASSUMP-001). Authenticity is **admin decision**, not automated vision/AI (ASSUMP-002).
- **Free-tier as design boundary:** Performance and availability targets are stated **best-effort** relative to provider sleep/cold starts (ASSUMP-003; NFR-AVL-001).
- **Modular backend:** Separation by concern (auth, catalog, checkout, payment mock, notification, admin) — NFR-MNT-001.
- **Replaceable payment abstraction:** Mock gateway can be swapped for a real provider later — NFR-MNT-002.

---

## 2.4 Assumptions

- **ASSUMP-001:** Payments are **strictly simulated**; no real GCash/card/bank processing in this phase.
- **ASSUMP-002:** **Authenticity verification** is **human-admin controlled**; no AI image verification in current scope.
- **ASSUMP-003:** **Free-tier** hosting constraints bound architecture, performance, and reliability expectations.

---

# 3. Specific Requirements

## 3.1 External Interface Requirements

### 3.1.1 User interfaces

- **Customer UI:** Web application for browsing, cart, checkout, mock payment flow, orders, profile, addresses; responsive and mobile-friendly (NFR-USE-002); checkout within five steps or fewer for first-time users (NFR-USE-001); authenticity and stock clearly visible before checkout (NFR-USE-003).
- **Admin UI:** Authenticated admin-only modules for inventory, verification dashboard, orders, shipment updates (FR-006, FR-050–055).
- **Branding:** **Vault Kicks logo** on **every** customer and admin page (FR-016).

### 3.1.2 Hardware interfaces

- **Client:** Standard web-capable devices (desktop/tablet/mobile browsers); no specialized hardware required.
- **Server / hosting (constraint):** **Free-tier** constraints — **RAM** budget per NFR-RES-001; **CPU** budget per NFR-RES-002; storage for logs/backups per NFR-RES-006 and NFR-DAT-003.

### 3.1.3 Software interfaces

| Interface | Description |
|-----------|-------------|
| **MySQL** | Primary relational database for entities in Appendix A; JDBC/JPA access; pooled connections (NFR-RES-005). |
| **SMTP / Mail provider** | Outbound email via **Spring Boot Starter Mail** (FR-060); templates with placeholders (FR-064); failures logged and retried asynchronously (FR-065; BR-06). |
| **Mock Payment Service** | Application-initiated mock payment requests and status results (`PENDING`, `SUCCESS`, `FAILED`) — FR-030–032; test/demo overrides (FR-033). |
| **HTTPS (deployment)** | Data in transit protected in deployment (NFR-SEC-003). |

---

## 3.2 Functional Requirements

Functional requirements are grouped by feature area. Identifier **FR-016** is the **stakeholder branding** requirement (logo on all pages).

### 3.2.1 Identity, access, and account (FR-001–FR-006)

| ID | Requirement |
|----|-------------|
| **FR-001** | The system shall implement **RBAC** with at least two roles: `Customer` and `Admin`. |
| **FR-002** | New customers shall register with **email**, **password**, **full name**, and **mobile number**. |
| **FR-003** | Authenticated users shall **log in** and **log out** securely. |
| **FR-004** | Customers shall update **profile** data (name, phone, default shipping address). |
| **FR-005** | Customers shall manage **multiple shipping addresses** (address book). |
| **FR-006** | **Administrative modules** shall be restricted to **authenticated admin** accounts only. |

### 3.2.2 Product catalog and discovery (FR-010–FR-017)

| ID | Requirement |
|----|-------------|
| **FR-010** | Display available products with **thumbnail**, **title**, **price**, and **stock status**. |
| **FR-011** | Show full product metadata: **brand**, **model**, **size**, **colorway**, **condition**, **price**, **photos**. |
| **FR-012** | **Keyword** search for products. |
| **FR-013** | **Filter** by brand, size, price range, availability; **sort** by price/newness. |
| **FR-014** | Display **stock availability per size variant**. |
| **FR-015** | Only admin-verified products shall show the **`Authentic Verified`** indicator. |
| **FR-016** | The **Vault Kicks logo** shall be displayed on **every page** of the customer-facing and admin-facing web application. |
| **FR-017** | The system shall allow unauthenticated (**guest**) users to browse the catalog (FR-010), view product details (FR-011), use search and filters/sort (FR-012, FR-013), and view size-level stock and authenticity indicators (FR-014, FR-015) without requiring account creation or login. |

### 3.2.3 Cart, checkout, and overselling protection (FR-020, FR-020a, FR-021–FR-025)

| ID | Requirement |
|----|-------------|
| **FR-020** | Customers shall **add**, **update quantity**, and **remove** cart items. |
| **FR-020a** | When a guest user attempts to add a product to cart, the system shall not add the item, shall show an account-required prompt/modal, shall provide **Create an Account** and **Log In** calls-to-action, and after successful registration/login shall return the user to the product or catalog page they were browsing (not forced to homepage). |
| **FR-021** | The system shall compute **subtotal**, **shipping fee**, and **grand total** automatically. Shipping fee is determined by the **Geographic Shipping Policy** defined in **§3.2.9**. Grand total equals subtotal plus shipping fee. Promotional discount handling, when implemented under **FR-051**, is applied to the subtotal before shipping calculation. |
| **FR-022** | During checkout, place a **temporary reservation lock** on selected size variants. |
| **FR-023** | Reservation locks shall **expire** after a **configurable** timeout (e.g., 10 minutes) if payment is not completed. |
| **FR-024** | Before order creation, perform **atomic stock validation** to prevent concurrent purchase of the same last item. |
| **FR-025** | Release reserved stock on **checkout cancel**, **timeout**, or **mock payment failure**. |

### 3.2.4 Mock payment processing (FR-030–FR-034)

| ID | Requirement |
|----|-------------|
| **FR-030** | Implement a **Mock Payment Service** simulating payment lifecycle **without** real financial API integration. |
| **FR-031** | Mock payment shall support at least **`PENDING`**, **`SUCCESS`**, and **`FAILED`**. |
| **FR-032** | On **`SUCCESS`**: create/confirm order and start fulfillment. On **`FAILED`**: keep order unconfirmed/cancelled and **release reservation**. On **`PENDING`**: keep reservation until timeout policy applies. |
| **FR-033** | Admin or test flow shall **force** mock outcomes (`SUCCESS`/`FAILED`) for demonstration/testing. |
| **FR-034** | On successful mock payment, generate an **order confirmation** record/receipt. |

### 3.2.5 Order management and fulfillment (FR-040–FR-044)

| ID | Requirement |
|----|-------------|
| **FR-040** | Customers shall view **full order history**. |
| **FR-041** | Expose order statuses: **Pending Payment**, **Paid**, **Packed**, **Shipped**, **Delivered**, **Cancelled**. |
| **FR-042** | Customers may **cancel** orders only **before shipment**. |
| **FR-043** | Admin shall record **courier** and **tracking number** when dispatched. |
| **FR-044** | Log all order state transitions with **timestamp** and **actor** (system/admin/customer). |

### 3.2.6 Admin inventory and authenticity (FR-050–FR-055)

| ID | Requirement |
|----|-------------|
| **FR-050** | Admin shall **create**, **update**, **archive**, and **restock** products and size variants. |
| **FR-051** | Admin shall set **pricing** and **promotional discounts**. |
| **FR-052** | **Sold-out** variants shall be marked **unavailable** in customer views. |
| **FR-053** | Admin shall have a **verification dashboard** for products pending authenticity review. |
| **FR-054** | Admin shall mark sneakers **`Authentic Verified`** or **`Rejected`**. |
| **FR-055** | Only **`Authentic Verified`** products shall be **purchasable** in the catalog. |

### 3.2.7 Email notification service (FR-060–FR-065)

| ID | Requirement |
|----|-------------|
| **FR-060** | Integrate email using **Spring Boot Starter Mail**. |
| **FR-061** | Send **welcome/registration-success** email after account creation. |
| **FR-062** | Send **order confirmation** email after mock payment returns **`SUCCESS`**. The email shall include itemized lines, **subtotal**, **shipping fee**, **grand total**, ship-to address snapshot, and a delivery expectation statement consistent with the active **Geographic Shipping Policy (§3.2.9)** — for the current scope, this is same-day delivery within the free-shipping cities. |
| **FR-063** | Send **shipping update** email when admin marks order **`Shipped`**. |
| **FR-064** | Use **reusable templates** with placeholders (name, order ID, status, tracking number). |
| **FR-065** | Email failures shall be **logged** and **retried asynchronously** without blocking checkout/order workflows. |

*Functional identifiers **FR-001** through **FR-083** are fully specified in §3.2, with additional catalog/cart gate requirements **FR-017** and **FR-020a**.*

### 3.2.8 Customer support (FR-070–FR-071)

| ID | Requirement |
|----|-------------|
| **FR-070** | Customers shall submit **support tickets** for system/order issues. |
| **FR-071** | Customers shall request **return/refund** with reason and details, subject to **admin review**. |

### 3.2.9 Geographic Shipping Policy (FR-080–FR-083)

**Scope statement.** Vault Kicks is a capstone academic project with intentionally limited geographic operating scope. Real-world shipping logistics — multi-courier integration, zone-based rate cards, weight and dimensional pricing, international customs, address validation against postal databases — are out of scope. The simplified geographic policy below models the local fulfillment footprint of a single-operator Cebu-based business and is sufficient to demonstrate the cart-to-order pricing flow (**FR-021**), the order confirmation receipt (**FR-034**), and the regional constraint on customer-facing operations.

| ID | Requirement |
|----|-------------|
| **FR-080** | The system shall apply a **zero shipping fee** to orders whose ship-to city is one of: **Cebu City, Mandaue City, Lapu-Lapu City, Talisay City, Minglanilla, Consolacion** (the **free-shipping cities**). City matching shall be case-insensitive and trim leading/trailing whitespace. |
| **FR-081** | The system shall apply a **flat shipping fee of ₱100** to orders shipping to any other location **within Cebu Province**. Province matching shall be case-insensitive against the value `Cebu`. |
| **FR-082** | The system shall apply a **zero shipping fee** to any order whose **subtotal is ₱5,000.00 or higher**, overriding **FR-081** (**FR-080** cities remain ₱0 regardless of subtotal). |
| **FR-083** | The system shall **reject checkout** with error code `UNSUPPORTED_SHIPPING_REGION` (HTTP 400) for any order whose ship-to province is not Cebu. The capstone scope is explicitly limited to Cebu Province; full national/international shipping logic is intentionally out of scope. |

---

## 3.3 Use Case Model

### 3.3.1 Actors

- **Guest (Unregistered User)** — browses the public catalog, views details, search, and filter; prompted to register/login when attempting add-to-cart.  
- **Customer** — browses catalog, checks out, pays via mock payment, tracks orders.  
- **Admin** — verifies authenticity, manages inventory, updates shipment status.  
- **System services** — Mock Payment Service, Email Notification Service, Inventory Reservation Service.

### 3.3.2 Detailed use cases (UC-GUEST-01 and UC-01 to UC-05)

#### UC-GUEST-01 Browse as guest

| Field | Description |
|--------|-------------|
| **Goal** | Allow unauthenticated visitors to explore Vault Kicks before account creation. |
| **Primary actor** | Guest (Unregistered User) |
| **Preconditions** | Visitor is not logged in and has no registered session. |
| **Trigger** | Guest opens the storefront. |
| **Main flow** | 1) View catalog. 2) Open product details. 3) Use search and filters/sort. |
| **Alternatives** | **A1 (Add to Cart):** Guest clicks add-to-cart → system shows registration/login prompt modal with **Create an Account** and **Log In** actions → after successful auth, return to prior catalog/product page. |
| **Postconditions** | Guest remains unauthenticated unless they choose to register/log in. |

#### UC-01 Customer registration with email notification

| Field | Description |
|--------|-------------|
| **Goal** | Customer creates an account and receives confirmation email. |
| **Primary actor** | Customer |
| **Preconditions** | Customer is not logged in. |
| **Trigger** | Customer submits registration form. |
| **Main flow** | 1) Enter account details. 2) Validate fields and email uniqueness. 3) Create account. 4) Send registration-success email. 5) Return success message. |
| **Alternatives** | **A1** Email exists → reject; prompt login/reset. **A2** Email send fails → registration still succeeds; queue/retry email. |
| **Postconditions** | Account active; audit log created. |

#### UC-02 Admin authenticity verification before listing

| Field | Description |
|--------|-------------|
| **Goal** | Only verified products are purchasable. |
| **Primary actor** | Admin |
| **Preconditions** | Admin authenticated; product **Pending Verification**. |
| **Trigger** | Admin opens verification dashboard. |
| **Main flow** | 1) Review product details/evidence. 2) Mark **Authentic Verified** or **Rejected**. 3) Update verification state. 4) If verified, allow purchasable catalog listing. |
| **Alternatives** | **A1** No permission → access denied. |
| **Postconditions** | Decision stored with timestamp and admin ID. |

#### UC-03 Checkout with temporary reservation and mock payment

| Field | Description |
|--------|-------------|
| **Goal** | Prevent overselling while simulating payment. |
| **Primary actor** | Customer |
| **Preconditions** | Logged in; cart has valid items. |
| **Trigger** | Customer selects **Proceed to Checkout**. |
| **Main flow** | 1) Validate stock per line. 2) Place temporary reservation per size variant. 3) Create order **Pending Payment**. 4) Initiate mock payment **PENDING**. 5) Receive **SUCCESS** or **FAILED**. 6) If **SUCCESS**, confirm order and deduct stock. 7) Generate confirmation record. 8) Send order confirmation email. |
| **Alternatives** | **A1** OOS → checkout blocked. **A2** Payment failed → cancel/fail order; release reservation. **A3** Pending timeout → reservation expires; order auto-cancelled. |
| **Postconditions** | Success: order **Paid**, stock committed. Failure: no committed deduction. |

#### UC-04 Admin marks order as shipped with email update

| Field | Description |
|--------|-------------|
| **Goal** | Notify customer when shipping starts. |
| **Primary actor** | Admin |
| **Preconditions** | Order **Paid** or **Packed**. |
| **Trigger** | Admin sets status to **Shipped**. |
| **Main flow** | 1) Enter courier and tracking. 2) Update status **Shipped**. 3) Log transition. 4) Send shipment email. |
| **Alternatives** | **A1** Email fails → status update remains; queue/retry email. |
| **Postconditions** | Customer sees tracking details. |

#### UC-05 Customer cancels before shipment

| Field | Description |
|--------|-------------|
| **Goal** | Controlled order cancellation. |
| **Primary actor** | Customer |
| **Preconditions** | Order not yet **Shipped**. |
| **Trigger** | Customer selects **Cancel Order**. |
| **Main flow** | 1) Check eligibility. 2) Cancel order. 3) Restore/reset inventory if needed. 4) Log cancellation. |
| **Alternatives** | **A1** Already **Shipped** → denial. |
| **Postconditions** | Order **Cancelled**; inventory integrity preserved. |

### 3.3.3 Sequence flows (textual)

**SF-01 — Checkout + reservation + mock payment + confirmation email**

1. Customer → Web App: checkout request  
2. Web App → Reservation Service: reserve stock (TTL configurable)  
3. Reservation Service → DB: atomic reservation lock  
4. Web App → Order Service: create order **Pending Payment**  
5. Order Service → Mock Payment Service: start simulation  
6. Mock Payment Service → Order Service: **SUCCESS** / **FAILED** / **PENDING**  
7. If **SUCCESS**: Order Service → DB: commit **Paid**, finalize stock  
8. If **SUCCESS**: Order Service → Email Service: order confirmation  
9. If **FAILED/TIMEOUT**: Order Service → Reservation Service: release reservation  
10. Order Service → Customer: result  

**SF-02 — Admin shipment update + notification**

1. Admin → Admin Portal: **Shipped** + tracking  
2. Admin Portal → Order Service: update  
3. Order Service → DB: status + audit  
4. Order Service → Email Service: shipped notification  
5. Order Service → Admin Portal: confirm  
6. Customer → Web App: view status/tracking  

**SF-03 — Authenticity verification workflow**

1. Admin → Dashboard: pending products  
2. Dashboard → Catalog Service: fetch **Pending Verification**  
3. Admin → Dashboard: **Verify** or **Reject**  
4. Dashboard → Catalog Service: submit decision  
5. Catalog Service → DB: decision + actor + timestamp  
6. Catalog Service → Customer catalog: purchasable only if verified  

---

# 4. Other Non-Functional Requirements

## 4.1 Performance

| ID | Requirement |
|----|-------------|
| **NFR-PER-001** | Product/catalog pages should respond within **3 seconds** under normal load on free-tier infrastructure. |
| **NFR-PER-002** | Checkout and mock payment status transition should complete within **5 seconds** for **95%** of requests. |
| **NFR-PER-003** | Reservation and stock deduction shall use **transactional consistency** under concurrent access. |

---

## 4.2 Safety and Security

| ID | Requirement |
|----|-------------|
| **NFR-SEC-001** | Passwords hashed with a strong one-way algorithm (e.g., **BCrypt**). |
| **NFR-SEC-002** | Authenticated endpoints shall enforce **authorization by role**. |
| **NFR-SEC-003** | Data in transit shall use **HTTPS** in deployment. |
| **NFR-SEC-004** | Administrative actions (verification, stock edits, order status) shall be **auditable**. |

---

## 4.3 Software Quality Attributes

### 4.3.1 Availability and reliability (NFR-AVL)

| ID | Requirement |
|----|-------------|
| **NFR-AVL-001** | **Best-effort** uptime on free hosting; graceful degradation during sleep/cold start. |
| **NFR-AVL-002** | Recover from process restarts without losing **confirmed orders** or **inventory integrity**. |
| **NFR-AVL-003** | **Idempotent** order processing to prevent duplicate orders on retries/timeouts. |

### 4.3.2 Maintainability and extensibility (NFR-MNT)

| ID | Requirement |
|----|-------------|
| **NFR-MNT-001** | Backend modules separated by concern (auth, catalog, checkout, payment mock, notification, admin). |
| **NFR-MNT-002** | **Payment provider abstraction** to allow replacing mock with a real gateway later. |
| **NFR-MNT-003** | Email templates and notification triggers configurable without full redesign. |

### 4.3.3 Additional quality categories (reference)

The following are documented in the baseline and apply across design and operations:

- **Usability** — NFR-USE-001 through NFR-USE-003.  
- **Resource optimization (free-tier)** — NFR-RES-001 through NFR-RES-006.  
- **Data integrity and backup** — NFR-DAT-001 through NFR-DAT-003 (ACID for stock-critical operations; immutable logs; scheduled backups per storage limits).

---

# 5. Other Requirements

## 5.1 Business rules (BR-01 to BR-06)

| ID | Rule |
|----|------|
| **BR-01** | Unverified products **cannot** be purchased. |
| **BR-02** | **Reservation** is required **before** payment simulation. |
| **BR-03** | Reservation **expiry** **auto-releases** stock. |
| **BR-04** | Only **successful** mock payments can transition order to **Paid**. |
| **BR-05** | Customer **cancellation** allowed only **before Shipped**. |
| **BR-06** | **Email failures** must **not** roll back successful business transactions. |

## 5.2 Integrity constraints (IC-01 to IC-07)

| ID | Constraint |
|----|------------|
| **IC-01** | **Overselling protection:** `stock_on_hand >= committed_qty + active_reserved_qty` always. |
| **IC-02** | **Reservation TTL:** `inventory_reservations.status = ACTIVE` becomes **EXPIRED** when `expires_at < now()`. |
| **IC-03** | **Purchase eligibility:** Order line insertion only if product is **AUTHENTIC_VERIFIED**. |
| **IC-04** | **Payment–order consistency:** `orders.status = PAID` only if payment transaction has terminal **SUCCESS**. |
| **IC-05** | **Cancellation:** No transition to **CANCELLED** when `status ∈ {SHIPPED, DELIVERED}`. |
| **IC-06** | **Idempotency:** Repeated callback/update for same **`mock_reference`** must not duplicate state transitions. |
| **IC-07** | **Auditability:** Admin verification, stock edits, and shipping updates shall create **`audit_logs`**. |

---

# 6. Appendices

## Appendix A — Data Dictionary

This appendix reproduces the **core entities (§8)** from the project requirements baseline. Primary keys (**PK**) and foreign keys (**FK**) are as stated in the source.

### A.1 `users`

**Purpose:** Customer and admin accounts (RBAC).

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `email` | Unique, not null |
| `password_hash` | Not null |
| `role` | Enum: `CUSTOMER`, `ADMIN` |
| `first_name` | Not null |
| `last_name` | Not null |
| `phone_number` | Nullable |
| `is_active` | Boolean, default true |
| `created_at`, `updated_at` | Timestamp |

**Rules:** Unique email; admin actions require `role = ADMIN`.

---

### A.2 `shipping_addresses`

**Purpose:** Multiple addresses per customer.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `user_id` | FK → `users.id`, not null |
| `recipient_name` | Not null |
| `phone_number` | Not null |
| `line1` | Not null |
| `line2` | Nullable |
| `city`, `province`, `postal_code` | Not null |
| `country` | Default `PH` |
| `is_default` | Boolean, default false |
| `created_at`, `updated_at` | Timestamp |

**Rules:** At most one default address per user.

---

### A.3 `products`

**Purpose:** Sneaker master record.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `sku` | Unique, not null |
| `brand`, `model` | Not null |
| `colorway` | Nullable |
| `condition` | Enum: `NEW`, `USED_LIKE_NEW`, `USED_GOOD` |
| `description` | Text |
| `base_price` | Decimal(10,2), not null |
| `verification_status` | Enum: `PENDING`, `AUTHENTIC_VERIFIED`, `REJECTED` |
| `is_active` | Boolean, default true |
| `created_at`, `updated_at` | Timestamp |

**Rules:** Only `AUTHENTIC_VERIFIED` products are purchasable.

---

### A.4 `product_images`

**Purpose:** Product media gallery.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `product_id` | FK → `products.id`, not null |
| `image_url` | Not null |
| `sort_order` | Int, default 0 |
| `created_at` | Timestamp |

**Rules:** One product, many images.

---

### A.5 `size_variants`

**Purpose:** Size-level stock and pricing.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `product_id` | FK → `products.id`, not null |
| `size_label` | Varchar, not null (e.g., US 9) |
| `stock_on_hand` | Int, not null, ≥ 0 |
| `price_override` | Decimal(10,2), nullable |
| `is_available` | Boolean, default true |
| `created_at`, `updated_at` | Timestamp |

**Rules:** Unique (`product_id`, `size_label`); stock cannot be negative.

---

### A.6 `authenticity_reviews`

**Purpose:** Admin verification trail.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `product_id` | FK → `products.id`, not null |
| `reviewed_by` | FK → `users.id` (admin), not null |
| `decision` | Enum: `AUTHENTIC_VERIFIED`, `REJECTED` |
| `notes` | Text, nullable |
| `reviewed_at` | Timestamp, not null |

**Rules:** Retain historical reviews for audit.

---

### A.7 `carts`

**Purpose:** Active customer cart.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `user_id` | FK → `users.id`, unique, not null |
| `created_at`, `updated_at` | Timestamp |

---

### A.8 `cart_items`

**Purpose:** Cart line items.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `cart_id` | FK → `carts.id`, not null |
| `size_variant_id` | FK → `size_variants.id`, not null |
| `quantity` | Int, not null, default 1 |
| `unit_price_snapshot` | Decimal(10,2), not null |
| `created_at`, `updated_at` | Timestamp |

**Rules:** Unique (`cart_id`, `size_variant_id`); quantity positive.

---

### A.9 `inventory_reservations`

**Purpose:** Temporary lock to prevent overselling.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `size_variant_id` | FK → `size_variants.id`, not null |
| `user_id` | FK → `users.id`, not null |
| `order_id` | FK → `orders.id`, nullable until created |
| `reserved_qty` | Int, not null |
| `status` | Enum: `ACTIVE`, `RELEASED`, `CONSUMED`, `EXPIRED` |
| `expires_at` | Timestamp, not null |
| `created_at`, `updated_at` | Timestamp |

**Rules:** Active reservation requires future `expires_at`; updates transactional.

---

### A.10 `orders`

**Purpose:** Purchase header.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `order_number` | Unique, not null |
| `user_id` | FK → `users.id`, not null |
| `shipping_address_id` | FK → `shipping_addresses.id`, not null |
| `status` | Enum: `PENDING_PAYMENT`, `PAID`, `PACKED`, `SHIPPED`, `DELIVERED`, `CANCELLED` |
| `subtotal_amount`, `shipping_fee`, `total_amount` | Decimal(10,2), not null |
| `discount_amount` | Decimal(10,2), default 0 |
| `payment_status` | Enum: `PENDING`, `SUCCESS`, `FAILED` |
| `created_at`, `updated_at` | Timestamp |

**Rules:** `PAID` requires payment `SUCCESS`; cancel only before `SHIPPED`.

---

### A.11 `order_items`

**Purpose:** Immutable purchased lines.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `order_id` | FK → `orders.id`, not null |
| `product_id` | FK → `products.id`, not null |
| `size_variant_id` | FK → `size_variants.id`, not null |
| `quantity` | Int, not null |
| `unit_price`, `line_total` | Decimal(10,2), not null |
| `created_at` | Timestamp |

**Rules:** Snapshot pricing preserved.

---

### A.12 `payment_transactions`

**Purpose:** Mock payment lifecycle log.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `order_id` | FK → `orders.id`, not null |
| `provider` | Varchar, default `MOCK` |
| `mock_reference` | Unique, not null |
| `status` | Enum: `PENDING`, `SUCCESS`, `FAILED` |
| `amount` | Decimal(10,2), not null |
| `requested_at` | Timestamp, not null |
| `resolved_at` | Timestamp, nullable |
| `failure_reason` | Varchar, nullable |
| `created_at`, `updated_at` | Timestamp |

**Rules:** One terminal status per transaction (`SUCCESS`/`FAILED`).

---

### A.13 `shipments`

**Purpose:** Shipment fulfillment details.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `order_id` | FK → `orders.id`, unique, not null |
| `courier_name`, `tracking_number` | Nullable until shipped |
| `shipped_at`, `delivered_at` | Timestamp, nullable |
| `created_at`, `updated_at` | Timestamp |

---

### A.14 `notification_logs`

**Purpose:** Email notification tracking.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `user_id` | FK → `users.id`, not null |
| `order_id` | FK → `orders.id`, nullable |
| `channel` | Enum: `EMAIL` |
| `template_code` | Enum: `WELCOME`, `ORDER_CONFIRMATION`, `ORDER_SHIPPED` |
| `recipient`, `subject` | Not null |
| `send_status` | Enum: `PENDING`, `SENT`, `FAILED`, `RETRYING` |
| `attempt_count` | Int, default 0 |
| `last_error` | Text, nullable |
| `sent_at` | Timestamp, nullable |
| `created_at`, `updated_at` | Timestamp |

---

### A.15 `audit_logs`

**Purpose:** Traceability for critical actions.

| Field | Type / constraint |
|-------|-------------------|
| `id` | PK, UUID |
| `actor_user_id` | FK → `users.id`, nullable (system events) |
| `action` | Varchar, not null |
| `entity_type` | Varchar, not null |
| `entity_id` | UUID, not null |
| `before_state`, `after_state` | JSON, nullable |
| `created_at` | Timestamp, not null |

---

### A.16 Relationship map (summary)

- `users` 1—* `shipping_addresses`  
- `users` 1—1 `carts`  
- `carts` 1—* `cart_items`  
- `products` 1—* `product_images`, `size_variants`, `authenticity_reviews`  
- `users` 1—* `authenticity_reviews` (reviewer)  
- `users` 1—* `orders`  
- `orders` 1—* `order_items`, `payment_transactions`, `notification_logs`  
- `orders` 1—1 `shipments`  
- `size_variants` 1—* `inventory_reservations`  
- `users` 1—* `inventory_reservations`, `notification_logs`, `audit_logs`  

---

## Appendix B — Group log

Placeholder for **Team 3** activity tracking (meetings, design reviews, implementation milestones, test runs). Update throughout the project lifecycle.

| Date | Activity | Members present | Notes / outcomes |
|------|----------|-----------------|-------------------|
| *TBD* | *e.g., SRS review* | *All* | *…* |
| | | | |
| | | | |

---

*End of IEEE_SRS_VaultKicks_V1.md*
