# Vault Kicks API (scaffold)

Spring Boot 3.2, Java 17, JPA + H2 (swap for MySQL per SRS).

## Run

```bash
cd backend
mvn spring-boot:run
```

- H2 console: `http://localhost:8080/h2-console` (JDBC URL from `application.properties`).
- **POST** `/api/v1/checkout/start` — JSON body `{ "userId": "…", "addressId": "…" }` (requires seeded user, address, cart lines).
- **GET** `/api/v1/carts/user/{userId}` — `CartService#getOrCreateForUser`.

## Package layout

| Package | Role |
|---------|------|
| `com.vaultkicks.model.entity` | JPA entities (`Product` = sneaker catalog row, `User`, `Order`, `Cart`, …) |
| `com.vaultkicks.model` | `Sneaker` listing POJO |
| `com.vaultkicks.repository` | Spring Data JPA |
| `com.vaultkicks.service` | `StockService`, `CheckoutService`, `CartService` |
| `com.vaultkicks.controller` | REST façade |

See **`VaultKicks_Design_Technical_Docs.md` §6** for DFD Level 2 traceability.
