package com.vaultkicks.repository;

import com.vaultkicks.model.entity.SizeVariant;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface SizeVariantRepository extends JpaRepository<SizeVariant, UUID> {

    /**
     * Pessimistic row lock for atomic stock check (DFD P3.3 / FR-024) during high-traffic drops.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from SizeVariant s where s.id = :id")
    Optional<SizeVariant> findByIdForUpdate(@Param("id") UUID id);
}
