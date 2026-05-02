package com.vaultkicks.cart.repository;

import com.vaultkicks.cart.entity.Cart;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CartRepository extends JpaRepository<Cart, UUID> {

    @EntityGraph(attributePaths = {"items", "items.sizeVariant", "items.sizeVariant.product"})
    Optional<Cart> findByUserId(UUID userId);
}
