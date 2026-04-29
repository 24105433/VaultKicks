package com.vaultkicks.repository;

import com.vaultkicks.model.entity.Cart;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface CartRepository extends JpaRepository<Cart, UUID> {

    Optional<Cart> findByUser_Id(UUID userId);

    @Query("""
            select distinct c from Cart c
            join fetch c.items i
            join fetch i.sizeVariant sv
            join fetch sv.product p
            where c.user.id = :userId
            """)
    Optional<Cart> findWithItemsByUserId(@Param("userId") UUID userId);
}
