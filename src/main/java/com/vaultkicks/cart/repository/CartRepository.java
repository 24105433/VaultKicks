package com.vaultkicks.cart.repository;

import com.vaultkicks.cart.entity.Cart;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CartRepository extends JpaRepository<Cart, UUID> {

    @EntityGraph(attributePaths = {
            "items",
            "items.sizeVariant",
            "items.sizeVariant.colorway",
            "items.sizeVariant.colorway.product",
            "items.sizeVariant.colorway.product.brand"
    })
    Optional<Cart> findByUserId(UUID userId);
}
