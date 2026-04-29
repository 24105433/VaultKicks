package com.vaultkicks.service;

import com.vaultkicks.model.entity.Cart;
import com.vaultkicks.model.entity.User;
import com.vaultkicks.repository.CartRepository;
import com.vaultkicks.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * DFD Level 2 <strong>P3.1</strong> — cart lifecycle ↔ Dcart (FR-020). UML {@code Cart#getOrCreateForUser}.
 */
@Service
public class CartService {

    private final CartRepository cartRepository;
    private final UserRepository userRepository;

    public CartService(CartRepository cartRepository, UserRepository userRepository) {
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
    }

    /**
     * US-014 / UML — idempotent cart acquisition per user.
     */
    @Transactional
    public Cart getOrCreateForUser(UUID userId) {
        return cartRepository.findByUser_Id(userId).orElseGet(() -> {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
            Cart cart = new Cart();
            cart.setUser(user);
            return cartRepository.save(cart);
        });
    }
}
