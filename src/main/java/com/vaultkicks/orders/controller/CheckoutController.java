package com.vaultkicks.orders.controller;

import com.vaultkicks.orders.dto.InitiateCheckoutRequest;
import com.vaultkicks.orders.dto.InitiateCheckoutResponse;
import com.vaultkicks.orders.dto.PayOrderRequest;
import com.vaultkicks.orders.dto.PayOrderResponse;
import com.vaultkicks.orders.dto.QuoteShippingRequest;
import com.vaultkicks.orders.dto.QuoteShippingResponse;
import com.vaultkicks.orders.service.CheckoutService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/checkout")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class CheckoutController {

    private final CheckoutService checkoutService;

    @PostMapping("/initiate")
    public ResponseEntity<InitiateCheckoutResponse> initiate(
            @RequestHeader("Idempotency-Key") String idempotencyKeyHeader,
            @Valid @RequestBody InitiateCheckoutRequest request,
            Authentication authentication) {
        UUID idempotencyKey = parseIdempotencyKey(idempotencyKeyHeader);
        InitiateCheckoutResponse response = checkoutService.initiateCheckout(
                authentication.getName(),
                idempotencyKey,
                request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/quote-shipping")
    public ResponseEntity<QuoteShippingResponse> quoteShipping(
            @Valid @RequestBody QuoteShippingRequest request, Authentication authentication) {
        QuoteShippingResponse body = checkoutService.quoteShipping(authentication.getName(), request);
        return ResponseEntity.ok(body);
    }

    @PostMapping("/{orderId}/pay")
    public ResponseEntity<PayOrderResponse> pay(
            @PathVariable UUID orderId,
            @Valid @RequestBody PayOrderRequest request,
            Authentication authentication) {
        PayOrderResponse response = checkoutService.payOrder(authentication.getName(), orderId, request);
        return ResponseEntity.ok(response);
    }

    private UUID parseIdempotencyKey(String header) {
        if (header == null || header.isBlank()) {
            throw new IllegalArgumentException("Idempotency-Key header is required");
        }
        try {
            return UUID.fromString(header.trim());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Idempotency-Key header must be a valid UUID");
        }
    }
}
