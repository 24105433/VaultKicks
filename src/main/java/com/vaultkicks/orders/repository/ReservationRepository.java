package com.vaultkicks.orders.repository;

import com.vaultkicks.common.enums.ReservationStatus;
import com.vaultkicks.orders.entity.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface ReservationRepository extends JpaRepository<Reservation, UUID> {

    /**
     * Inline-expiry helper: find ACTIVE reservations on a specific size variant
     * that have already expired. CheckoutService calls this at the start of every
     * /api/checkout/initiate to clean up stale holds before computing availability.
     *
     * Uses the (size_variant_id, status) index from V6.
     */
    @Query(
            """
            SELECT r FROM Reservation r
            WHERE r.sizeVariant.id = :sizeVariantId
              AND r.status = com.vaultkicks.common.enums.ReservationStatus.ACTIVE
              AND r.expiresAt < :now
            """)
    List<Reservation> findExpiredActiveBySizeVariant(
            @Param("sizeVariantId") UUID sizeVariantId, @Param("now") LocalDateTime now);

    /**
     * Bulk status update for expiry. Used after findExpiredActiveBySizeVariant
     * returns rows. Modifying query for performance — avoids loading entities.
     */
    @Modifying
    @Query(
            """
            UPDATE Reservation r
            SET r.status = com.vaultkicks.common.enums.ReservationStatus.EXPIRED
            WHERE r.id IN :ids
            """)
    int markExpired(@Param("ids") List<UUID> ids);

    /**
     * Find all active reservations for an order. Used during payment success
     * to flip them to CONSUMED in one shot.
     */
    @Query("SELECT r FROM Reservation r WHERE r.order.id = :orderId AND r.status = :status")
    List<Reservation> findByOrderIdAndStatus(
            @Param("orderId") UUID orderId, @Param("status") ReservationStatus status);
}
