package com.vaultkicks.catalog.repository;

import com.vaultkicks.catalog.entity.SizeVariant;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SizeVariantRepository extends JpaRepository<SizeVariant, UUID> {

    List<SizeVariant> findByProductIdAndActiveTrue(UUID productId);

    /**
     * Pessimistic write lock used by CheckoutService during reservation creation.
     *
     * <p>MUST be called inside a transaction. The lock is held until the transaction
     * commits, serializing concurrent checkouts on the same size variant — this is
     * the runtime enforcement of IC-01.
     *
     * <p>On MySQL InnoDB this issues SELECT ... FOR UPDATE.
     * On H2 (test profile in MySQL mode) the lock semantics are weaker but the
     * SELECT will still succeed; integration tests cover the non-locking logic.
     * The race-condition demo against real MySQL covers actual contention.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT sv FROM SizeVariant sv WHERE sv.id = :id")
    Optional<SizeVariant> findByIdForUpdate(@Param("id") UUID id);
}
