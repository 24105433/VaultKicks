# Vault Kicks — Customer-Side Data Flow Diagrams (PlantUML)

**Notation:** The repository standardizes on the **system-wide** DFD set under `docs/uml/` (component-style PlantUML). At Level 0, the **Customer** external entity corresponds to **Customer** in `dfd_l0_context.puml`; **Payment Gateway** and **Logistics Provider** from the legacy customer-only sketch map to **Mock Payment** / **Email provider** boundaries and **Order Fulfillment (5.0)** inside the unified Level 1 decomposition.

---

## Part 1 — Level 0: Context diagram

Single high-level process **Vault Kicks E-Commerce System** with external entities **Customer**, **Payment Gateway**, and **Logistics Provider** — represented in the unified context diagram below.

![DFD Level 0 — context (includes Customer external entity)](docs/uml/rendered/dfd_l0_context.png)

Source: [`docs/uml/dfd_l0_context.puml`](docs/uml/dfd_l0_context.puml)

---

## Part 2 — Level 1: Process decomposition (customer perspective)

Level 1 breaks the customer view into **four** top-level areas in the narrative reading guide; the **executable** diagram file aggregates those concerns into the five major processes (**1.0–5.0**) with shared data stores **D1–D5** (see `VaultKicks_Design_Technical_Docs.md` §1.2). **D2** includes **`products`**, **`colorways`**, **`size_variants`**, and **`product_images`** after **F10**.

![DFD Level 1 — major processes (customer + admin + stores)](docs/uml/rendered/dfd_l1_processes.png)

Source: [`docs/uml/dfd_l1_processes.puml`](docs/uml/dfd_l1_processes.puml)

---

## Part 3 — Level 2: Checkout & reservation (customer-critical path)

Checkout, reservation TTL, scheduler-driven expiry, and release map directly to **Process 3** Level 2 in the shared diagram (FR-020–025).

![DFD Level 2 — checkout & reservation](docs/uml/rendered/dfd_l2_checkout.png)

Source: [`docs/uml/dfd_l2_checkout.puml`](docs/uml/dfd_l2_checkout.puml)

---

### Level 1 — reading guide

| Area | Sub-processes | Data stores / notes |
|------|----------------|---------------------|
| **1.0 User Authentication** | **1.1 Register** — new account; **1.2 Login** — session; **1.3 Logout / Session** — end session | **D1 User Accounts** (**FR-002/003**). |
| **2.0 Browse & Filter Catalog** | *(not decomposed here)* | **D2** — **Product**, **Colorway**, **SizeVariant**, images (**FR-010–015**). |
| **3.0 Manage Shopping Cart** | **3.1 Add or Update Item** — line qty, **SizeVariant**, price snapshot; **3.2 Remove Item** — drop line; **3.3 View Cart Summary** — read cart | **D1** + **D2** (**FR-020**). |
| **4.0 Checkout & Payment** | *(not decomposed here)* | **D2**, **D1**, **D3**, **Payment Gateway** (**FR-021–025**, **FR-030–034**). |

*Mock Payment Service in the SRS maps to the **Payment Gateway** external entity at this abstraction level.*
