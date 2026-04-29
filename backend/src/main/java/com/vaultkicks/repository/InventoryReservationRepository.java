package com.vaultkicks.repository;

import com.vaultkicks.model.enums.ReservationStatus;
import com.vaultkicks.model.entity.InventoryReservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface InventoryReservationRepository extends JpaRepository<InventoryReservation, UUID> {

    @Query("""
            select coalesce(sum(r.reservedQty), 0)
            from InventoryReservation r
            where r.sizeVariant.id = :sizeVariantId
              and r.status = :status
            """)
    Long sumReservedQtyByVariantAndStatus(
            @Param("sizeVariantId") UUID sizeVariantId,
            @Param("status") ReservationStatus status);
}
