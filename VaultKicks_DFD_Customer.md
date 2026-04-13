# Vault Kicks — Customer-Side Data Flow Diagrams (Mermaid)

**Notation:** `flowchart LR` (left-to-right). **External entities** use `[brackets]`; **processes** use `((ovals))`; **data stores** use `[(cylinders)]`. Terminology aligns with the Vault Kicks model (**SizeVariant**, **colorway**, **Product**, **Mock Payment** gateway).

---

## Part 1 — Level 0: Context diagram

Single high-level process **Vault Kicks E-Commerce System** with external entities **Customer**, **Payment Gateway**, and **Logistics Provider**.

```mermaid
flowchart LR
  C[Customer]
  PG[Payment Gateway]
  LP[Logistics Provider]
  VK((Vault Kicks E-Commerce System))

  C -->|Login Credentials, Search Queries, Order Details| VK
  VK -->|Product Listings, Order Confirmation, Invoice| C
  VK <-->|Payment Request / Authorization| PG
  VK -->|Delivery Instructions| LP
```

---

## Part 2 — Level 1: Process decomposition (customer perspective)

Level 1 breaks the customer view into **four** top-level areas. **1.0 User Authentication** and **3.0 Manage Shopping Cart** are **decomposed** into sub-processes; **2.0** and **4.0** stay single bubbles. Data stores **D1–D3** unchanged; **4.0** still writes **D3** (orders, reservations, payment records).

```mermaid
flowchart LR
  C[Customer]

  subgraph G1["1.0 User Authentication"]
    direction TB
    A1((1.1 Register))
    A2((1.2 Login))
    A3((1.3 Logout / Session))
  end

  P2((2.0 Browse & Filter Catalog))

  subgraph G3["3.0 Manage Shopping Cart"]
    direction TB
    K1((3.1 Add or Update Item))
    K2((3.2 Remove Item))
    K3((3.3 View Cart Summary))
  end

  P4((4.0 Checkout & Payment))

  D1[(D1: User Accounts)]
  D2[(D2: Product Catalog)]
  D3[(D3: Orders & Transactions)]
  PG[Payment Gateway]

  C -->|Sign-up data| A1
  C -->|Login credentials| A2
  C -->|End session| A3
  A1 <-->|Create user, role| D1
  A2 <-->|Validate credentials| D1
  A3 <-->|Clear session flags| D1
  A1 -->|Welcome / errors| C
  A2 -->|Session, profile| C
  A3 -->|Logged out| C

  C -->|Search, filters by brand, colorway, SizeVariant| P2
  P2 <-->|Read Product, SizeVariant, stock| D2
  P2 -->|Listings, detail incl. colorway| C

  C -->|SKU, SizeVariant, qty| K1
  C -->|Line id / SKU| K2
  C -->|Open cart| K3
  K1 <-->|Resolve price snapshot, availability| D2
  K1 <-->|Cart lines for user| D1
  K2 <-->|Delete line, adjust qty| D1
  K2 <-->|Release SizeVariant selection| D2
  K3 <-->|Read cart lines| D1
  K3 <-->|Labels: brand, model, colorway| D2
  K1 -->|Updated cart| C
  K2 -->|Updated cart| C
  K3 -->|Cart summary| C

  C -->|Checkout, address, pay| P4
  P4 <-->|Cart + catalog snapshots| D2
  P4 <-->|User, cart owner| D1
  P4 <-->|Order, reservation, payment| D3
  P4 <-->|Payment Request / Authorization| PG
  P4 -->|Order Confirmation, Invoice| C
```

---

### Level 1 — reading guide

| Area | Sub-processes | Data stores / notes |
|------|----------------|---------------------|
| **1.0 User Authentication** | **1.1 Register** — new account; **1.2 Login** — session; **1.3 Logout / Session** — end session | **D1 User Accounts** (**FR-002/003**). |
| **2.0 Browse & Filter Catalog** | *(not decomposed here)* | **D2** — **Product**, **SizeVariant**, **colorway** filters (**FR-010–015**). |
| **3.0 Manage Shopping Cart** | **3.1 Add or Update Item** — line qty, **SizeVariant**, price snapshot; **3.2 Remove Item** — drop line; **3.3 View Cart Summary** — read cart | **D1** + **D2** (**FR-020**). |
| **4.0 Checkout & Payment** | *(not decomposed here)* | **D2**, **D1**, **D3**, **Payment Gateway** (**FR-021–025**, **FR-030–034**). |

*Mock Payment Service in the SRS maps to the **Payment Gateway** external entity at this abstraction level.*
