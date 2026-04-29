package com.vaultkicks.controller;

import com.vaultkicks.controller.dto.CheckoutStartRequest;
import com.vaultkicks.service.CheckoutService;
import com.vaultkicks.service.CheckoutService.CheckoutResult;
import com.vaultkicks.service.InsufficientStockException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * HTTP façade for the checkout pipeline — DFD <strong>Customer</strong> → Level 2 P3.x → <strong>Database</strong>.
 * Maps to US-016 / UC-03 initiation (payment step would be a follow-on endpoint).
 */
@RestController
@RequestMapping("/api/v1")
public class CheckoutController {

    private final CheckoutService checkoutService;

    public CheckoutController(CheckoutService checkoutService) {
        this.checkoutService = checkoutService;
    }

    /**
     * Starts checkout: validates cart (implicit P3.1), totals (P3.2), reserves stock (P3.3–P3.4), persists order.
     */
    @PostMapping("/checkout/start")
    public ResponseEntity<?> startCheckout(@Valid @RequestBody CheckoutStartRequest request) {
        try {
            CheckoutResult result = checkoutService.startCheckout(request.getUserId(), request.getAddressId());
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                    "orderId", result.orderId().toString(),
                    "orderNumber", result.orderNumber(),
                    "reservationExpiresAt", result.reservationExpiresAt().toString(),
                    "reservationCount", result.reservationCount()
            ));
        } catch (InsufficientStockException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "INSUFFICIENT_STOCK", "message", e.getMessage()));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "BAD_REQUEST", "message", e.getMessage()));
        }
    }
}
