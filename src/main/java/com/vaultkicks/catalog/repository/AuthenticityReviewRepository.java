package com.vaultkicks.catalog.repository;

import com.vaultkicks.catalog.entity.AuthenticityReview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AuthenticityReviewRepository extends JpaRepository<AuthenticityReview, UUID> {
    List<AuthenticityReview> findByProductIdOrderByReviewedAtDesc(UUID productId);
}
