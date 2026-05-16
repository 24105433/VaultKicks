# VaultKicks Backend (Spring Boot)

VaultKicks is an online sneaker shop backend built with Spring Boot, focused on secure user identity, inventory reliability, and scalable modular domain growth across phased delivery.

## Prerequisites

- Java 17
- MySQL 8
- Maven 3.8+

## Run Locally

```bash
./mvnw spring-boot:run
```

## Run Tests

```bash
./mvnw test
```

## Phase Status

- [x] Phase 1: project skeleton + User entity (DONE)
- [ ] Phase 2: auth registration service
- [ ] Phase 3: auth controller endpoints
- [ ] Phase 4: login/authentication wiring
- [ ] Phase 5: RBAC and protected routes
- [ ] Phase 6: catalog domain
- [ ] Phase 7: cart domain
- [ ] Phase 8: end-to-end checkout and orders
- [ ] Phase 9: admin/support/audit modules

## Known issues

- **Smoke tests temporarily disabled** — Testcontainers cannot auto-detect Docker Desktop on this Windows machine despite Docker working correctly via the CLI. Tests are marked `@Disabled` until this is resolved. Manual verification via `mvn spring-boot:run` plus a database `DESCRIBE users` query is used in lieu of automated tests for Phase 1.
