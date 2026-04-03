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

Decomposition of the customer-facing bubble into **1.0–4.0** processes and data stores **D1–D3**. Example logic: **4.0 Checkout & Payment** persists to **D3 Orders & Transactions**; browsing uses **D2** (products, **SizeVariant** stock, **colorway** metadata).

```mermaid
flowchart LR
  C[Customer]

  P1((1.0 User Authentication))
  P2((2.0 Browse & Filter Catalog))
  P3((3.0 Manage Shopping Cart))
  P4((4.0 Checkout & Payment))

  D1[(D1: User Accounts)]
  D2[(D2: Product Catalog)]
  D3[(D3: Orders & Transactions)]

  PG[Payment Gateway]

  C -->|Credentials, session start| P1
  P1 <-->|Read / validate account| D1
  P1 -->|Session token, profile| C

  C -->|Search, filters by brand, colorway, SizeVariant| P2
  P2 <-->|Read Product, SizeVariant, stock| D2
  P2 -->|Listings, detail incl. colorway| C

  C -->|Add / update / remove lines| P3
  P3 <-->|Resolve SKU, SizeVariant, price snapshot| D2
  P3 <-->|Cart owner| D1
  P3 -->|Cart summary| C

  C -->|Checkout, shipping address, pay| P4
  P4 <-->|Read cart context, catalog snapshots| D2
  P4 <-->|Persist order, payment, reservation| D3
  P4 <-->|Payment Request / Authorization| PG
  P4 -->|Order Confirmation, Invoice| C
```

---

### Level 1 — reading guide

| Flow | Meaning |
|------|--------|
| **Customer ↔ 1.0 ↔ D1** | Registration/login and account data (**FR-002/003**). |
| **Customer ↔ 2.0 ↔ D2** | Catalog discovery; filters may use **colorway**, brand, and **SizeVariant** availability (**FR-010–015**). |
| **Customer ↔ 3.0 ↔ D2 / D1** | Cart lines reference **Product** / **SizeVariant** from **D2**; session ties to **D1**. |
| **Customer ↔ 4.0 ↔ D2 / D3 / Payment Gateway** | Checkout writes **Orders & Transactions** (**D3**); mock/real gateway exchange (**FR-030–034**); confirmation back to **Customer**. |

*Mock Payment Service in the SRS maps to the **Payment Gateway** external entity at this abstraction level.*
