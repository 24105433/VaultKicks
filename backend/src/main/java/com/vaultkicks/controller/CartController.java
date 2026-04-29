package com.vaultkicks.controller;

import com.vaultkicks.model.entity.Cart;
import com.vaultkicks.service.CartService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

/**
 * DFD P3.1 / US-014 — expose {@link CartService#getOrCreateForUser(UUID)} for the storefront.
 */
@RestController
@RequestMapping("/api/v1/carts")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getOrCreate(@PathVariable UUID userId) {
        try {
            Cart cart = cartService.getOrCreateForUser(userId);
            return ResponseEntity.ok(Map.of("cartId", cart.getId().toString(), "userId", userId.toString()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }
}
