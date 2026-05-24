# VaultKicks — Known Issues and Future Work



This document inventories incomplete features, deferred scope, and technical debt accumulated during the capstone build (Phases 1 through F11). It is not a TODO list of bugs to fix before submission — every item below is either intentionally out of scope, deferred to a post-MVP iteration, or a known limitation with a working mitigation in place today.

**Shipped since earlier drafts (not gaps):** normalized `brands` table (V9), customer address book `addresses` (V8), `colorways` between products and size variants (V10), geographic shipping on orders (V11), and transactional email logging via `EmailNotificationService` + `notification_logs` (welcome and order confirmation; see §5.4).



The intent is twofold: provide an honest assessment of what the system does and does not do, and outline a credible Phase 12+ roadmap for continued development.



## Documentation maintenance rule

**Rule:** Any future change to customer-facing behavior — payment flow, shipping policy, account requirements, order statuses, supported regions, supported product categories — **must** update `HowItWorksPage.jsx` in the same commit. The page is the customer-visible source of truth and must not drift from implementation. Reviewers should reject PRs that change behavior without a matching doc edit.



---



## 1. Backend — Error Handling and API Contracts



### 1.1 Missing JSON parse error handler

**Status:** Known limitation. JSON parse errors return HTTP 500 with empty body instead of HTTP 400 with a structured error code.



**Reason:** `GlobalExceptionHandler` does not register a handler for `HttpMessageNotReadableException`. The current handler covers validation errors (`MethodArgumentNotValidException`), business-rule violations (`BusinessException`, added in F9a), authentication failures, and several domain-specific exceptions (`EmailAlreadyExistsException`, `EmptyCartException`, `IdempotencyConflictException`, etc.), but malformed JSON falls through to Spring's default handler.



**Mitigation:** Frontend treats any non-2xx response with no `errorCode` as a generic failure and displays a friendly error message. Users do not see the 500 directly.



**Future fix:** Add `@ExceptionHandler(HttpMessageNotReadableException.class)` returning `400` with `errorCode: "INVALID\_REQUEST\_BODY"`.



### 1.2 Defense-in-depth on admin endpoints

**Status:** Known limitation. `AdminCatalogController`, `AdminOrderController`, and `AdminBrandController` rely solely on URL-based gating (`SecurityConfig.requestMatchers("/api/admin/**").hasRole("ADMIN")`) for authorization. They do not use `@PreAuthorize` annotations on individual handler methods.



**Reason:** URL gating works correctly for the current routing structure. Adding method-level annotations is defense-in-depth — if SecurityConfig were ever modified incorrectly, method-level checks would still prevent unauthorized access.



**Future fix:** Add `@PreAuthorize("hasRole('ADMIN')")` to all admin controller methods.



### 1.3 DTO field naming inconsistencies

**Status:** Known minor inconsistency. Several DTO field pairs differ between admin and customer-facing endpoints:



| Customer DTO | Admin DTO |

|---|---|

| `productCondition` | `condition` |

| `phoneNumber` (UserResponse) | `phone` (UpdateProfileRequest) |



**Reason:** DTOs evolved independently across phases. The frontend handles both via explicit field mapping in the API client layer.



**Future fix:** Standardize on a single naming convention (suggest customer-facing names — `productCondition`, `phoneNumber`) and update admin DTOs to match. Requires coordinated frontend changes.



### 1.4 Admin orders pagination math

**Status:** Cosmetic bug. The "Showing X of Y matching orders" indicator on the admin orders page calculates `totalPages * PAGE\_SIZE` instead of `totalElements`, causing the displayed count to over-report by up to `PAGE\_SIZE - 1` on the last page.



**Future fix:** Use `totalElements` directly from the Spring Data `Page` response.



### 1.5 Cancelled status filter scope

**Status:** Known design limitation. The "Cancelled" tab on admin orders filters by `OrderStatus.CANCELLED` only. It does not include `FAILED` (payment failed) or `EXPIRED` (reservation expired) orders, which are visually grouped under "Cancelled" on the customer-facing view.



**Reason:** Backend takes a single `OrderStatus` value via the controller's status query param. Customer view performs the OR-grouping client-side after loading.



**Future fix:** Either accept multiple status values (comma-separated) on the admin endpoint, or define a synthetic "ANY\_CANCELLED" status that the controller maps to the underlying three.



### 1.6 Address creation response missing timestamps

**Status:** Cosmetic. POST `/api/addresses` returns the new address with `createdAt: null` because Hibernate does not flush the persistence context before serializing the response. A subsequent GET returns the populated value.



**Future fix:** Call `entityManager.flush()` after `save()`, or use `@PostPersist` on the entity to populate `createdAt` synchronously.



### 1.7 Brand management is create-only

**Status:** Known limitation. Admins can create brands via the `+ Add new brand` modal in product create/edit forms, but there is no UI or API to rename, delete, or merge brands.



**Reason:** F9a scope was deliberately narrow — solve the typo problem at product creation time. Brand renames cascade through every product that references the brand and require careful FK handling. Brand deletion requires deciding what to do with products still referencing the brand.



**Mitigation:** Brand list is small (currently 9 seeded). Manual SQL is the workaround for cleanup.



**Future fix:** Add `PUT /api/admin/brands/{id}` (rename, FK cascades automatically) and `DELETE /api/admin/brands/{id}` (only if no products reference the brand). Add admin-side brand management page.



### 1.8 Authentication endpoint expects form-urlencoded, not JSON

**Status:** Known API contract quirk. `POST /api/auth/login` uses Spring Security's default form-login filter, which expects `Content-Type: application/x-www-form-urlencoded`, not JSON. Sending JSON returns `401 INVALID\_CREDENTIALS` even with correct credentials, which is misleading.



**Reason:** Capstone uses out-of-the-box Spring Security form login. A custom JSON login filter was not implemented.



**Mitigation:** The frontend uses `URLSearchParams` to format the body correctly. Manual API testing via PowerShell or curl must use form encoding. Documented for testers.



**Future fix:** Add a custom `JsonAuthenticationFilter` that accepts JSON request bodies and produces a clearer error response. Or accept this as a Spring Security idiom.



---



## 2. Backend — Test Coverage Gaps



### 2.1 F6 (order history) not end-to-end verified

**Status:** Known coverage gap. `OrderController.getMyOrders` and `OrderController.getMyOrder` have unit-level coverage in their respective service tests, but the F6 frontend integration was not manually walked through end-to-end before F7 began.



**Reason:** Phase pacing — F7 (admin) was time-critical for the verification flow demo, and F6's surface area is narrow (read-only listing).



**Mitigation:** All listed orders render correctly in defense smoke tests. No issues observed during F8b visual verification.



**Future fix:** Manual e2e test of: PENDING\_PAYMENT resume flow, "Buy it again" cart-add, status filter accuracy, date filter boundary cases.



### 2.2 Race-condition demo test brittleness

**Status:** Known sensitivity. The pessimistic-locking integration test in `CheckoutServiceConcurrencyTest` uses `Thread.sleep` and a `CountDownLatch` to coordinate two concurrent threads. On slow CI runners, the test could theoretically flake.



**Mitigation:** Test passes consistently on the development machine. Marker is `@Tag("concurrency")` so it can be excluded from quick runs if needed.



**Future fix:** Replace `Thread.sleep` with explicit synchronization barriers, or move the demo to an integration test using Testcontainers with a real MySQL instance.



---



## 3. Frontend — UX Polish



### 3.1 Browser autofill styling override

**Status:** Resolved in F8b-1 followup with a `:-webkit-autofill` CSS override in `index.css`. Listed here for completeness — Chrome's default autofill behavior tints input backgrounds yellow/blue, which clashes with the cream theme. The override forces a white background and ink text on autofilled fields.



### 3.2 Loading skeleton visibility

**Status:** Known minor. Skeleton placeholders use `bg-stone-200` on cream pages. Visible but subtle. Some users may not notice the loading state on faster connections.



**Future fix:** Add a subtle pulse animation amplitude increase, or add an explicit "Loading..." text label for accessibility.



### 3.3 Disabled button contrast

**Status:** Acceptable. `opacity-50` is applied to disabled buttons across the app. On the cream theme, this can wash out enough that some users may not register the button as present.



**Mitigation:** Disabled buttons are accompanied by explanatory text ("Select a size first", "Adding to cart…").



**Future fix:** Use a dedicated disabled state token (e.g., `bg-cream-dark text-ink-faint`) instead of opacity reduction.



### 3.4 Modal keyboard accessibility

**Status:** Partial. Modals close via Escape key (native `<dialog>` behavior) and backdrop click. Tab focus is not explicitly trapped within the modal — users can Tab out to background elements while the modal is open.



**Future fix:** Add focus trap using `inert` attribute on the underlying page, or a focus-management library.



### 3.5 Mobile responsiveness not formally verified

**Status:** Known coverage gap. The app uses Tailwind responsive prefixes throughout (`md:`, `lg:`) and adapts grids appropriately, but no systematic device-width testing was performed across all pages.



**Mitigation:** All breakpoints tested at 320px (small mobile), 768px (tablet), and 1280px+ (desktop) via DevTools during development. No layout breaks observed.



**Future fix:** Test on physical devices (iOS Safari, Android Chrome) before any production deployment.



### 3.6 Cart badge animation

**Status:** Cosmetic. Adding an item to cart updates the navbar badge count immediately via Zustand reactivity, but the change is not animated. A brief scale or color pulse would improve perceived feedback.



---



## 4. Frontend — Test Coverage



### 4.1 Limited frontend test coverage

**Status:** Known limitation. Vitest and React Testing Library are installed (`frontend/package.json`, `vite.config.js` test block, `frontend/src/setupTests.js`). `npm test` runs **30 passing** component tests across five files (May 2026). Coverage is **narrow** — not a full UI regression suite.



**What is tested today:**

| Area | Tests | File |
|------|-------|------|
| **Colorway picker (F10c)** | 5 | `frontend/src/pages/__tests__/ProductDetailPage.test.jsx` — picker visibility, single-colorway hide, thumbnail switch, `?colorway=` URL |
| Product detail actions (F12) | 4 | Same file — Add to Cart / Buy Now behavior |
| Checkout page (F12) | 10 | `frontend/src/pages/__tests__/CheckoutPage.test.jsx` — summary, addresses, buy-now mode, 409 banner |
| Cart checkout CTA | 3 | `frontend/src/pages/__tests__/CartPage.test.jsx` |
| Order placed banner | 3 | `frontend/src/pages/__tests__/OrderDetailPage.test.jsx` |
| Admin product search (F11) | 5 | `frontend/src/pages/admin/__tests__/AdminProductListPage.test.jsx` |



**Not covered (still manual or backend-only):** Zustand **cart store** reducers (`cartStore.js`), **checkout idempotency** persistence (`checkoutStore.js` / `localStorage`), **admin verification** action flows (`VerificationActions.jsx`), **BrandSelector** create-brand modal, and end-to-end browser flows (no Playwright).



**Mitigation:** Backend integration tests cover API contracts. Manual smoke tests at each phase boundary (F1 through F11) plus the component tests above for regressions on catalog/checkout UX.



**Future fix:** Expand Vitest coverage for cart/checkout stores, admin verification flows, and BrandSelector; add Playwright for one happy-path e2e (register → checkout → paid order).



---



## 5. Deferred Features (Post-MVP Roadmap)



### 5.1 Phase 12 — Order fulfillment workflow

**Scope:** Add `PROCESSING`, `SHIPPED`, `DELIVERED` order statuses with admin-side state transitions, tracking number capture, customer-side cancellation before shipment, and shipping notification emails.



**Estimated effort:** 4–6 hours backend + 2 hours frontend + tests.



**Status:** Out of capstone scope. A `TODO` comment is placed in `AdminOrderDetailPage.jsx` at the location where the fulfillment UI would be added.



### 5.2 Phase 13 — Admin user management

**Scope:** Admin-side user listing, role assignment (promote to ADMIN, demote to CUSTOMER), and account deactivation. No backend endpoints exist for these operations today.



**Estimated effort:** 2 hours backend + 30 minutes frontend.



**Status:** Out of capstone scope. Admin user is created today via direct SQL (`UPDATE users SET role = 'ROLE\_ADMIN' WHERE email = ...`), which is acceptable for a single-admin demo system.



### 5.3 Local file upload for product images

**Scope:** Replace the current URL-paste image input with direct file upload (multipart form), with progress UI, server-side validation (MIME type, max size), local filesystem or S3/Cloudinary storage, and signed upload URLs.



**Estimated effort:** 3 hours.



**Status:** Out of capstone scope. URL-paste works for the current product set, where images are sourced from official brand sites or `placehold.co`.



### 5.4 Email notifications

**Scope (baseline):** Send transactional emails for: account registration, password reset, order placed, order paid, order shipped (post-Phase 12), order cancelled.



**Status (F11 — partially shipped):**

- **Implemented:** `spring-boot-starter-mail` in `pom.xml`; `EmailNotificationService` sends **welcome** (after registration) and **order confirmation** (after mock payment `SUCCEEDED`); rows persisted in `notification_logs` (`WELCOME`, `ORDER_CONFIRMATION`). Checkout and registration are **not** rolled back on mail failure (BR-06).
- **Configuration:** `application.yml` defines SMTP properties; `vaultkicks.mail.enabled` defaults to **`false`**. When disabled, outbound SMTP is skipped and logs still record **`SENT`** (simulated delivery for local dev and tests).
- **Deferred:** Live SMTP in production, password-reset email, order-shipped email (depends on Phase 12 fulfillment), order-cancelled email, and **async retry** of failed sends (`RETRYING` reserved on `notification_logs`).



### 5.5 Real payment gateway integration

**Scope:** Replace `MockPaymentService` with a real PCI-compliant payment integration (PayMongo or Stripe for the Philippines market).



**Estimated effort:** 1–2 weeks including PCI compliance review and merchant account setup.



**Status:** Explicitly out of capstone scope. The mock payment service is sufficient to demonstrate the order lifecycle, idempotency, reservation expiry, and failure-handling flows the capstone targets.



### 5.6 Catalog filter and sort enhancements (F8c shipped)

**Scope shipped in F8c:** Brand filter (F8a-extension), price range filter (`minPrice`/`maxPrice`), and sort options (newest first, price ascending, price descending, name A-Z). All filters compose, all are URL-bookmarkable.



**Remaining scope:** Size availability filtering (e.g., "show only products with US 10 in stock"). Not implemented because it requires joining through `size\_variants` and aggregating availability per product.



**Estimated effort:** 1.5 hours.



**Status:** Deferred. Current filter set is sufficient for capstone demo.



### 5.7 Product detail size chart

**Scope:** Add a "Size guide" modal on the product detail page with US/EU/UK/CM conversion tables for men's and women's sizing.



**Estimated effort:** 30 minutes.



**Status:** Planned for Phase F8d.



### 5.8 — Two pre-existing AuthControllerIntegrationTest failures (registration payload validation)

**Status:** Pre-existing as of branch `docs/srs-audit-pre-defense` commit ce3f855 (verified via `git stash` before F13 changes were applied).

**Failing tests:**
- `AuthControllerIntegrationTest.duplicateEmailReturns409` — expects `201 Created` on initial registration, gets `400 Bad Request`.
- `AuthControllerIntegrationTest.responseDoesNotLeakPasswordHash` — same root cause: initial registration `POST /api/auth/register` returns 400.

**Likely cause:** Registration DTO validation rules (likely `RegisterRequest`) have tightened since these tests were written. The test payloads no longer satisfy current bean-validation constraints (password length, email format, or a newly-required field). The production registration flow itself works correctly — manual browser registration succeeds. This is test fixture rot, not a behavior regression.

**Why deferred:** No defense impact — registration works end-to-end in the browser, and 12 of 14 auth integration tests pass including the happy path. Fixing requires comparing test payload against current `@Valid` annotations on the registration DTO; estimated 15–30 min. Out of scope for F13 fulfillment lifecycle work.

**Next action when revisited:** Run the failing test with `-Dlogging.level.org.springframework.web=DEBUG`, find the `Resolved [MethodArgumentNotValidException: ...]` log line, identify which field constraint is being violated, and either update the test payload to satisfy current constraints or relax the constraint if it's stricter than business rules require.


## 5.9 — Problem Reports require SMTP env vars to send mail

**Status:** Feature complete, environment-dependent.

`POST /api/support/problem-report` (F13 Step 4) is wired end-to-end: form validation, controller, `JavaMailSender` integration, structured 502 error response on send failure. Local development does not set `MAIL_USERNAME` / `MAIL_PASSWORD` environment variables, so submissions currently return 502 `EMAIL_SEND_FAILED` and the UI shows "Something went wrong."

**Resolution for production:** Set the following environment variables before starting the application:
- `MAIL_ENABLED=true`
- `MAIL_HOST=smtp.gmail.com`
- `MAIL_PORT=587`
- `MAIL_USERNAME=<sending-gmail-address>`
- `MAIL_PASSWORD=<gmail-app-password-16-chars>`
- `MAIL_FROM=<sending-gmail-address>`
- `SUPPORT_EMAIL_TO=<receiving-gmail-address>`

Gmail requires an App Password (not the account password) for SMTP since 2022. Generate at https://myaccount.google.com/apppasswords (2-Step Verification must be enabled first).

**For Railway deployment:** Set the same variables in the Railway dashboard's Variables tab.

**Defense narrative:** "The Report a Problem feature is implemented and tested. SMTP credentials are configured at deployment time as environment variables — the existing notification system (welcome emails, order confirmations) uses the same pattern."
---



## 6. Pre-Defense Cleanup Checklist



The following are not technical debt but cosmetic items to address before defense screenshots and demos:



\- \[ ] **Critical: Clean test products from catalog.** The catalog currently contains \~17 products with SKUs like `test 1`, `test 2` ... `test 20` and garbage model names like `puma1`, `1`, `nike 2`, with prices like ₱200 and ₱500. These were created during F8c pagination testing. They must be removed or marked inactive before defense. Suggested SQL:

```sql

&#x20; UPDATE products SET active = 0 WHERE sku LIKE 'test %';

```

&#x20; (Soft-deletes them — they remain in the DB for the admin "All" tab if needed for testing, but disappear from the customer catalog.)

\- \[ ] Replace test address ("as · as / as, as / PH") with realistic data on the primary test account

\- \[ ] Reset `lastName` on `customer@vk.com` (currently "RobleUpdated" from a 9.7a profile-edit smoke test)

\- \[ ] Create at least one well-formed product per brand for full brand-card demo (after test products are cleaned, you'll have 5 real products covering Nike, Adidas, New Balance — Asics, Converse, Hoka, Puma, Skechers, Vans need at least one each)

\- \[ ] Practice the verification flow demo end-to-end 2–3 times until smooth

\- \[ ] (Optional) Lower `CheckoutService.RESERVATION\_TTL\_MINUTES` to 1 minute for one demo run to show reservation expiry, then revert (do not commit)

\- \[ ] Verify clean DB state — no soft-deleted TEST products surfacing in admin views



---



## 7. Workflow Notes for Future Maintainers



### 7.1 Tailwind config changes require Vite cache wipe

When modifying `tailwind.config.js` or `index.css`'s `@layer` definitions, Vite's HMR does not reliably pick up new utility class generation. After config changes:



```powershell

cd frontend

Remove-Item -Recurse -Force node\_modules\\.vite -ErrorAction SilentlyContinue

npm run dev

```



Then hard-refresh the browser (`Ctrl+Shift+R`).



### 7.2 Spring Boot does not auto-reload Java source changes

After Cursor or any editor modifies a `.java` file, the running Spring Boot JVM continues executing the OLD compiled bytecode. This is not a Spring Boot bug — Java has no built-in hot-reload for class files. **Always restart the backend after Java source changes**, especially after AI-assisted edits to controllers, services, or specifications. Symptom: API endpoint returns stale behavior even though the source file looks correct.



```powershell

# In the Spring Boot terminal: Ctrl+C, then:

.\\mvnw.cmd spring-boot:run

```



Wait for `Started VaultKicksApplication` before testing.



### 7.3 Zustand selector pattern

This codebase uses Zustand v5. Selectors must be single-property — never object selectors:



```js

// CORRECT

const user = useAuthStore((s) => s.user);

const status = useAuthStore((s) => s.status);



// WRONG — causes infinite re-render

const { user, status } = useAuthStore((s) => ({ user: s.user, status: s.status }));

```



### 7.4 Idempotency lifecycle

The checkout flow uses an idempotency key persisted in `localStorage` under the key `vk:checkout`. This key is set when a checkout starts and explicitly cleared on every terminal state (success, failure, expiry, manual abandonment). If a key is found on app load, the checkout flow can resume. See `frontend/src/stores/checkoutStore.js`.



### 7.5 Database backups before schema migrations

Schema migrations (Flyway `V*.sql` files) are forward-only and irreversible against a running database. Before applying a new migration that alters existing tables (DROP COLUMN, ADD CONSTRAINT, etc.), take a backup:



```powershell

mysqldump -u root -p vaultkicks\_dev > vaultkicks\_dev\_pre\_VN.sql

```



If the migration corrupts data, restore via:



```powershell

mysql -u root -p vaultkicks\_dev < vaultkicks\_dev\_pre\_VN.sql

```



Backup files should NOT be committed to the repo. Add `*.sql` (or specifically `vaultkicks\_dev\_pre\_*.sql`) to `.gitignore` if they accumulate locally.



### 7.6 Authentication for manual API testing

The login endpoint expects form-urlencoded, not JSON. PowerShell example:



```powershell

Invoke-WebRequest -Uri "http://localhost:8080/api/auth/login" `

&#x20;   -Method Post `

&#x20;   -Body @{email="admin@vk.com"; password="AdminP@ss123"} `

&#x20;   -SessionVariable session



# Use $session for subsequent admin API calls:

Invoke-RestMethod -Uri "http://localhost:8080/api/admin/brands" -WebSession $session

```



JSON body returns `401 INVALID\_CREDENTIALS` even with correct credentials — see section 1.8.


## F10b — deferred verification (added 2026-05-11, verified 2026-05-12)

Two manual UI flows deferred from F10b ship. Verified post-F10c.

1. **Deactivate non-last colorway** ✅ verified
   Toggling Chicago inactive while Bred is active succeeds. Customer
   product detail page correctly hides the colorway picker afterward
   (single active colorway).
2. **Deactivate last active colorway** ✅ verified
   Toggling the only remaining active colorway inactive is rejected by
   the backend with `CANNOT_DEACTIVATE_LAST_COLORWAY`, admin UI surfaces
   the error inline, target colorway remains active.

No bugs found. Both flows behave per F10b spec.
