# VaultKicks Capstone — Session Handoff

**Last updated:** May 2, 2026 (after Phase 8 commit)
**Current state:** Phase 8 (Cart) verified and pushed. Ready for Phase 9 (Checkout).

---

## How to use this doc

Paste this entire file into a new Claude chat with the message:

> "I'm continuing my VaultKicks capstone build. Read this handoff doc and pick up where we left off. Don't re-summarize — just confirm you've read it, then ask what I want to do next."

Claude will then have full context to resume.

---

## Project overview

**Name:** VaultKicks
**Type:** USC Computer Engineering capstone — online sneaker shop with admin authenticity verification
**Repo:** https://github.com/24105433/VaultKicks (main branch)
**Local path:** `D:\VaultKicks` (Windows 11)
**Stack:** Spring Boot 3.3.11 + Java 17 + Maven + MySQL 8 + Flyway + Spring Security 6 + Spring Session JDBC + Lombok
**Future:** React + Vite SPA frontend, Railway hosting (free tier)

**Key SRS commitments:**
- Mock payments only (ASSUMP-001 — no real Stripe/PayPal integration)
- Human admin authenticity verification (ASSUMP-002)
- Free-tier hosting friendly (ASSUMP-003)
- Session-based auth, NOT JWT (NFR-MNT-001)
- Modular monolith, ~10 internal packages

---

## Phase progress

| Phase | Module | Status |
|---|---|---|
| 1 | Project skeleton, User entity, V1+V2 migrations | ✅ Committed |
| 2 | AuthService.register() + 9 unit tests | ✅ Committed |
| 3 | AuthController + GlobalExceptionHandler + integration tests | ✅ Committed |
| 4 | Login/logout/me + Spring Session JDBC + full SecurityConfig | ✅ Committed |
| 5 | RBAC infrastructure (@PreAuthorize, /api/admin/ping) | ✅ Committed |
| 6 | Catalog public read endpoints + V3+V4 migrations + IC-03 enforcement | ✅ Committed |
| 7a | Admin catalog CRUD + verification workflow (FR-014, FR-016) | ✅ Committed |
| 8 | Cart module — user-scoped cart, add/update/remove/clear | ✅ Committed (latest commit: 5ab57e5) |
| 9 | **Checkout** — reservation locking, mock payment, idempotency | ⏳ NEXT |
| 10 | Notifications (email service with retry) | ⏳ Pending |
| 11 | Audit log (IC-07) | ⏳ Pending |
| 7b | Cloudinary image upload integration | ⏳ Deferred (was split out of Phase 7) |
| Frontend | React + Vite SPA | ⏳ Pending |

---

## Current API endpoints (working, verified)

### Public (no auth)
- `POST /api/auth/register` — register customer (role forced to CUSTOMER)
- `POST /api/auth/login` — form login, returns JSESSIONID cookie
- `GET /api/catalog/products` — paginated public product list (only AUTHENTIC_VERIFIED)
- `GET /api/catalog/products?q=...` — search across brand/model/colorway/sku
- `GET /api/catalog/products/{id}` — product detail (404 for non-verified — IC-03)

### Authenticated (any role)
- `POST /api/auth/logout` — invalidate session, return 204
- `GET /api/auth/me` — current user info
- `GET /api/cart` — current user's cart
- `POST /api/cart/items` — add item (creates cart lazily if needed)
- `PUT /api/cart/items/{itemId}` — update quantity (0 = remove)
- `DELETE /api/cart/items/{itemId}` — remove specific item
- `DELETE /api/cart` — clear all items (cart row stays)

### Admin only (ROLE_ADMIN)
- `GET /api/admin/ping` — sanity check endpoint
- `POST /api/admin/products` — create product (forced PENDING status)
- `GET /api/admin/products` — list ALL products (any status)
- `GET /api/admin/products/{id}` — get any product
- `PUT /api/admin/products/{id}` — partial update
- `DELETE /api/admin/products/{id}` — soft-delete (active=false)
- `POST /api/admin/products/{id}/verify` — mark AUTHENTIC_VERIFIED + audit log
- `POST /api/admin/products/{id}/reject` — mark REJECTED + audit log (reason mandatory)
- `POST /api/admin/products/{id}/size-variants` — upsert variant
- `DELETE /api/admin/products/{id}/size-variants/{variantId}` — soft-delete variant
- `POST /api/admin/products/{id}/images` — add image URL
- `DELETE /api/admin/products/{id}/images/{imageId}` — remove image

---

## Database schema (current)

**vaultkicks_dev** in MySQL 8 (Local instance MySQL80)

**Flyway migrations applied: V1 → V5**

Tables:
- `users` — id, email, password_hash (BCrypt cost 12), role (CUSTOMER/ADMIN), first_name, last_name, phone_number, active, created_at, updated_at
- `spring_session`, `spring_session_attributes` — Spring Session JDBC tables (V2)
- `flyway_schema_history` — Flyway tracking
- `products` — id, sku, brand, model, colorway, description, **product_condition** (NOT `condition` — reserved word), base_price, verification_status (PENDING/AUTHENTIC_VERIFIED/REJECTED), active, created_at, updated_at
- `size_variants` — id, product_id, size_label, stock_on_hand, committed_qty, price_override, active
- `product_images` — id, product_id, image_url, sort_order
- `authenticity_reviews` — id, product_id, reviewer_user_id, decision, notes, reviewed_at (FR-016 audit trail)
- `carts` — id, user_id (UNIQUE — one per user), created_at, updated_at
- `cart_items` — id, cart_id, size_variant_id, quantity (1-10 CHECK constraint), UNIQUE(cart_id, size_variant_id)

**V4 seed data:**
- 4 demo products (3 AUTHENTIC_VERIFIED + 1 PENDING)
- AJ1 Chicago, Yeezy 350 Zebra, NB 990v5, Dunk Panda (PENDING)
- 9 size variants with hardcoded UUIDs `a1000001-...`, `a2000002-...` etc.
- 4 product images at `placehold.co/600x400?text=...`

**V4 product UUIDs (for testing):**
- Nike AJ1: `11111111-1111-1111-1111-111111111111` (VERIFIED)
- Yeezy 350: `22222222-2222-2222-2222-222222222222` (VERIFIED)
- NB 990v5: `33333333-3333-3333-3333-333333333333` (VERIFIED)
- Dunk Panda: `44444444-4444-4444-4444-444444444444` (PENDING)

**V4 size variant UUIDs:**
- AJ1 US 8: `a1000001-1111-1111-1111-111111111101`
- AJ1 US 9: `a1000001-1111-1111-1111-111111111102`
- AJ1 US 10: `a1000001-1111-1111-1111-111111111103`
- Yeezy US 9: `a2000002-2222-2222-2222-222222222201`
- Yeezy US 10: `a2000002-2222-2222-2222-222222222202`
- Yeezy US 11: `a2000002-2222-2222-2222-222222222203`
- NB US 9: `a3000003-3333-3333-3333-333333333301`
- NB US 10: `a3000003-3333-3333-3333-333333333302`
- Dunk US 9 (PENDING): `a4000004-4444-4444-4444-444444444401`

---

## Test users (registered in dev DB)

**Admin:** `admin@vk.com` / `AdminP@ss123` (registered as customer, manually promoted to ADMIN via `UPDATE users SET role = 'ADMIN'`)
**Customer:** `customer@vk.com` / `MyP@ssw0rd!`
**Other test customer:** `cart-test@vk.com` / `MyP@ssw0rd!` (created by integration tests)

---

## Architecture decisions locked in

- **BCrypt cost 12** for password hashing
- **Session-based auth** with JSESSIONID cookies (HttpOnly, SameSite=Lax, Secure in prod), 30-min idle timeout, max 3 sessions per user
- **HikariCP max-pool-size: 5** (free-tier MySQL friendly)
- **Hibernate ddl-auto: validate** (NEVER update/create — Flyway owns the schema)
- **UUID primary keys as CHAR(36)** with `@JdbcTypeCode(SqlTypes.CHAR)` to fix Hibernate 6.5 binary-storage bug (in BaseEntity)
- **Enum storage as VARCHAR + CHECK constraint** (NOT MySQL ENUM type) for H2 test portability
- **All `condition` columns renamed to `product_condition`** — `condition` is a MySQL-reserved-ish word that broke Hibernate-generated INSERTs
- **Privilege escalation prevention** at multiple layers: RegisterRequest has no role field, AuthService forces UserRole.CUSTOMER, admin-only endpoints to mutate role
- **User enumeration protection** — same "invalid credentials" response for unknown email and wrong password
- **Uniform error envelope** for all 4xx/5xx: `{timestamp, status, errorCode, message, path, fieldErrors?}`
- **Two-layer RBAC:** SecurityConfig URL pattern + `@PreAuthorize` on services/controllers (defense-in-depth)
- **IC-03 enforcement at multiple layers:** catalog public endpoints filter by AUTHENTIC_VERIFIED, cart add-to-cart rejects non-purchasable, will be re-checked at checkout
- **Cart is user-scoped (one per user, persisted)**, NOT session-scoped
- **CSRF disabled for API endpoints** — current exclusion list: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/admin/**`, `/api/cart/**` (TODO comment notes this is temporary until React frontend wires up CSRF token endpoint)

---

## Project file structure (key directories)

```
D:\VaultKicks\
├── pom.xml
├── src/
│   ├── main/
│   │   ├── java/com/vaultkicks/
│   │   │   ├── VaultkicksApplication.java
│   │   │   ├── auth/
│   │   │   │   ├── controller/AuthController.java
│   │   │   │   ├── dto/RegisterRequest.java, UserResponse.java, LoginRequest.java, CurrentUserResponse.java
│   │   │   │   ├── entity/User.java
│   │   │   │   ├── mapper/UserMapper.java
│   │   │   │   ├── repository/UserRepository.java
│   │   │   │   └── service/AuthService.java, AppUserDetailsService.java
│   │   │   ├── admin/
│   │   │   │   └── controller/AdminPingController.java
│   │   │   ├── catalog/
│   │   │   │   ├── controller/CatalogController.java, AdminCatalogController.java
│   │   │   │   ├── dto/ProductSummaryResponse.java, ProductDetailResponse.java
│   │   │   │   ├── dto/admin/CreateProductRequest.java, UpdateProductRequest.java, AdminProductResponse.java, etc.
│   │   │   │   ├── entity/Product.java, SizeVariant.java, ProductImage.java, AuthenticityReview.java
│   │   │   │   ├── repository/ProductRepository.java, SizeVariantRepository.java, ProductImageRepository.java, AuthenticityReviewRepository.java
│   │   │   │   └── service/CatalogService.java, AdminCatalogService.java
│   │   │   ├── cart/
│   │   │   │   ├── controller/CartController.java
│   │   │   │   ├── dto/AddCartItemRequest.java, UpdateCartItemRequest.java, CartResponse.java
│   │   │   │   ├── entity/Cart.java, CartItem.java
│   │   │   │   ├── repository/CartRepository.java, CartItemRepository.java
│   │   │   │   └── service/CartService.java
│   │   │   └── common/
│   │   │       ├── BaseEntity.java
│   │   │       ├── config/SecurityConfig.java, PasswordConfig.java
│   │   │       ├── enums/UserRole.java, ProductCondition.java, VerificationStatus.java
│   │   │       ├── error/ErrorResponse.java, GlobalExceptionHandler.java
│   │   │       └── exception/EmailAlreadyExistsException.java, WeakPasswordException.java, ResourceNotFoundException.java
│   │   └── resources/
│   │       ├── application.yml, application-dev.yml, application-prod.yml
│   │       └── db/migration/V1__... → V5__create_cart_tables.sql
│   └── test/
│       ├── java/com/vaultkicks/
│       │   ├── auth/service/AuthServiceTest.java
│       │   ├── auth/controller/AuthControllerIntegrationTest.java
│       │   ├── auth/AuthFlowIntegrationTest.java
│       │   ├── admin/controller/AdminPingControllerIntegrationTest.java
│       │   ├── catalog/controller/CatalogControllerIntegrationTest.java, AdminCatalogControllerIntegrationTest.java
│       │   └── cart/controller/CartControllerIntegrationTest.java
│       └── resources/application-test.yml (H2 in MySQL mode)
```

**Test count:** ~37 passing + 1 skipped (smoke test disabled pending Testcontainers fix)

---

## Tooling state

- **Java 17.0.18** (Eclipse Adoptium Temurin) — installed via MSI
- **Maven 3.9.15** — installed at `C:\Maven\apache-maven-3.9.15`, on PATH
- **MySQL 8** (Local instance MySQL80) — running, MySQL Workbench installed
- **Cursor IDE** with Agent mode + Claude Sonnet 4.5/4.7
- **PowerShell** for API testing via `Invoke-WebRequest -SessionVariable`
- **Docker Desktop 4.71.0** installed BUT **Testcontainers integration broken** on Windows (uses `dockerDesktopLinuxEngine` named pipe, Testcontainers expects `docker_engine`). Working around by using H2 in MYSQL mode for tests. **Smoke test in VaultkicksApplicationTests is @Disabled.** Will need to revisit before Phase 9 (checkout) since SELECT FOR UPDATE testing requires real MySQL.

---

## Known issues / TODOs

1. **Phase 9 BLOCKER:** Testcontainers + Docker Desktop named pipe mismatch. Checkout's reservation locking (`SELECT ... FOR UPDATE`) cannot be reliably tested on H2. Options: (a) fix Testcontainers config to use `dockerDesktopLinuxEngine` pipe, (b) write checkout tests as non-locking integration tests + manually verify locking with two PowerShell sessions, (c) use a hosted MySQL test container service.

2. **Cosmetic bug:** First create product response returns empty `createdAt`/`updatedAt`. Subsequent reads show timestamps correctly. Fix: `productRepository.saveAndFlush(product)` in `createProduct()` before mapping.

3. **HttpMessageNotReadableException → 500 instead of 400.** Empty request body should return 400 Bad Request. Add `@ExceptionHandler(HttpMessageNotReadableException.class)` to GlobalExceptionHandler.

4. **CSRF temporarily disabled** for `/api/admin/**` and `/api/cart/**`. When React frontend is built, add a `/api/csrf-token` endpoint and re-enable CSRF for these paths.

5. **Cloudinary deferred to Phase 7b** — image upload uses URL strings only for now. Phase 7b will add multipart file upload + Cloudinary SDK integration.

6. **MySQL root password was visible in chat** (`%M1ari*Del#LT`). User should rotate before deploying.

7. **`spring.jpa.open-in-view: true` warning** in dev logs. Set to `false` in production config to avoid lazy-load surprises during view rendering. (Not critical since we don't have a view layer.)

8. **Spring Boot 3.3.x deprecation warning** about `UserDetailsService beans will not be used for username/password login` — false alarm, our `DaoAuthenticationProvider` IS using it correctly. Can suppress later.

---

## Phase 9 (Checkout) — what's coming

This is the **hardest module in the entire project.** Key requirements:

- **IC-01 (reservation locking):** Customer initiates checkout → reservation rows created with `expires_at = NOW() + 15min` → `SELECT ... FOR UPDATE` on `size_variants` to atomically increment `committed_qty`. Concurrent checkouts must serialize correctly.
- **IC-04 (payment-order consistency):** Payment "succeeds" (mock service) → order status flips to PAID → reservations consumed (delete reservations, keep committed_qty). If payment fails, reservations expire and committed_qty is decremented in cleanup.
- **IC-06 (idempotency):** Customer can submit same checkout twice (e.g., browser retry) without creating two orders. Use idempotency key from request.
- **Hybrid expiry pattern:** Reservations expire at 15min via background `@Scheduled` cleanup AND inline check on next checkout attempt.
- **Mock payment service:** Random success/fail with configurable rate (default 90% success). Returns mock transaction ID.

Tables to add (V6):
- `orders` — id, user_id, status, total_amount, idempotency_key (UNIQUE), created_at, paid_at, etc.
- `order_items` — id, order_id, size_variant_id, quantity, unit_price_at_purchase, line_total
- `reservations` — id, size_variant_id, order_id, quantity, status (ACTIVE/CONSUMED/EXPIRED), expires_at, created_at
- `payments` — id, order_id, amount, status (PENDING/SUCCEEDED/FAILED), mock_transaction_id, created_at

Endpoints:
- `POST /api/checkout/initiate` — create reservations, return order in PENDING_PAYMENT
- `POST /api/checkout/{orderId}/pay` — mock payment, transition to PAID or FAILED
- `GET /api/orders` — customer's order history
- `GET /api/orders/{id}` — single order detail

---

## How to resume in a new chat

After pasting this doc, here are the typical next moves:

**A. Continue building (Phase 9):**
> "Send the Phase 9 (Checkout) prompt. Keep in mind the Testcontainers blocker — let's discuss how to handle locking tests before generating code."

**B. Pause backend, build a small frontend:**
> "Pause backend phases. Generate a minimal React + Vite frontend that hits the existing endpoints (login, browse, add to cart). I want to see something visual."

**C. Fix the known issues first:**
> "Before Phase 9, let's fix the createdAt-empty bug, the HttpMessageNotReadableException → 400 mapping, and re-enable CSRF properly with a token endpoint."

**D. Take a break:**
> Just... take a break. Come back tomorrow. The repo is in a clean, fully-committed state.

---

## Session notes / learnings

- Cursor has a habit of "cleaning up" pom.xml dependencies it doesn't think are needed. Removed `mysql-connector-j`, `flyway-mysql`, and the H2 test scope at various points. Always check with `Select-String "<dep-name>" pom.xml` after a Cursor edit.
- MySQL Workbench's "run all" button executes the entire editor, not the selected line. Use Ctrl+Shift+Enter (or Ctrl+Enter on highlighted text) for safety. Accidentally dropped the dev DB once — Flyway recovery was instant.
- PowerShell `curl` is aliased to `Invoke-WebRequest` (not real curl). Use `curl.exe` or `Invoke-WebRequest -UseBasicParsing` to avoid the security warning prompt.
- Spring Security `hasRole("ADMIN")` requires authority `"ROLE_ADMIN"` — the `ROLE_` prefix is conventional. Our `UserRole.authority()` method returns `"ROLE_" + name()` to match.
- BCrypt hashes generated outside the app (e.g., online generators) often don't match the password they claim to hash. Always generate via the running app's `BCryptPasswordEncoder` or use the "register then UPDATE role" workflow.
- `SELECT ... FOR UPDATE` does not work on H2 the same way it does on MySQL. Will matter for Phase 9.
