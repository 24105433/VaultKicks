package com.vaultkicks.catalog.repository;

import com.vaultkicks.catalog.entity.Colorway;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ColorwayRepository extends JpaRepository<Colorway, UUID> {

    List<Colorway> findByProduct_IdOrderByCreatedAtAsc(UUID productId);

    long countByProduct_IdAndActive(UUID productId, boolean active);

    List<Colorway> findByProduct_IdAndActiveOrderByCreatedAtAsc(UUID productId, boolean active);

    Optional<Colorway> findBySkuIgnoreCase(String sku);

    boolean existsBySkuIgnoreCase(String sku);
}
