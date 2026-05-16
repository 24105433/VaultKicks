package com.vaultkicks.orders.repository;

import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.orders.entity.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface OrderRepository extends JpaRepository<Order, UUID>, JpaSpecificationExecutor<Order> {

    /**
     * Idempotency lookup: same key + same payload returns existing order (200 OK).
     * Different payload with same key throws IdempotencyConflictException at the service layer.
     */
    Optional<Order> findByIdempotencyKey(UUID idempotencyKey);

    /**
     * Customer order history — paginated, newest first.
     * Uses the (user_id, created_at DESC) index from V6.
     */
    @EntityGraph(attributePaths = {
            "items",
            "items.sizeVariant",
            "items.sizeVariant.colorway",
            "items.sizeVariant.colorway.product",
            "items.sizeVariant.colorway.product.brand",
            "payments"
    })
    @Query("SELECT o FROM Order o WHERE o.user.id = :userId ORDER BY o.createdAt DESC")
    Page<Order> findByUserIdOrderByCreatedAtDesc(@Param("userId") UUID userId, Pageable pageable);

    /**
     * Customer's single-order detail view. Eager-loads what the response DTO needs
     * to avoid N+1 selects when serializing.
     */
    @EntityGraph(attributePaths = {
        "user",
        "items",
        "items.sizeVariant",
        "items.sizeVariant.colorway",
        "items.sizeVariant.colorway.product",
        "items.sizeVariant.colorway.product.brand",
        "payments",
        "reservations"
    })
    @Query("SELECT o FROM Order o WHERE o.id = :id")
    Optional<Order> findWithDetailsById(@Param("id") UUID id);

    /**
     * Used by status filters / admin views (later phases).
     */
    Page<Order> findByStatus(OrderStatus status, Pageable pageable);
}
