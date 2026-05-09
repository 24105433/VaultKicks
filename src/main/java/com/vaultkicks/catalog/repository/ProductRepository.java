package com.vaultkicks.catalog.repository;

import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.common.enums.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID>, JpaSpecificationExecutor<Product> {

    /**
     * Public catalog listing (IC-03 enforcement): only verified + active products.
     */
    Page<Product> findByVerificationStatusAndActive(
            VerificationStatus verificationStatus, boolean active, Pageable pageable);

    /**
     * Public search across brand, model, colorway, sku.
     * Only AUTHENTIC_VERIFIED + active products are returned.
     */
    @Query("""
            SELECT p FROM Product p
            WHERE p.verificationStatus = :status
              AND p.active = true
              AND (
                LOWER(p.brand.name) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(p.model) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(p.colorway) LIKE LOWER(CONCAT('%', :q, '%'))
                OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :q, '%'))
              )
            """)
    Page<Product> searchPurchasable(@Param("q") String query,
            @Param("status") VerificationStatus status,
            Pageable pageable);

    /**
     * Single product fetch — used for product detail page.
     * Caller decides whether to filter by purchasability (admin sees pending/rejected; customer doesn't).
     */
    Optional<Product> findBySku(String sku);
}
