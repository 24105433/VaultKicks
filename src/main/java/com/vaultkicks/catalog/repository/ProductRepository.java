package com.vaultkicks.catalog.repository;

import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.common.enums.VerificationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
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

    @EntityGraph(attributePaths = {"brand", "colorways"})
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findWithDetailsById(@Param("id") UUID id);

    @Override
    @EntityGraph(attributePaths = {"brand", "colorways"})
    Page<Product> findAll(Specification<Product> spec, Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"brand", "colorways"})
    Page<Product> findAll(Pageable pageable);
}
