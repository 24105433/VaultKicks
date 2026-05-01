package com.vaultkicks.catalog.repository;

import com.vaultkicks.catalog.entity.SizeVariant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SizeVariantRepository extends JpaRepository<SizeVariant, UUID> {

    List<SizeVariant> findByProductIdAndActiveTrue(UUID productId);
}
