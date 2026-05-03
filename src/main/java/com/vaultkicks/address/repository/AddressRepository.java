package com.vaultkicks.address.repository;

import com.vaultkicks.address.entity.Address;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AddressRepository extends JpaRepository<Address, UUID> {

    /** All addresses for a user, default first, then newest first. */
    @Query("SELECT a FROM Address a WHERE a.user.id = :userId ORDER BY a.isDefault DESC, a.createdAt DESC")
    List<Address> findAllByUserId(@Param("userId") UUID userId);

    Optional<Address> findByIdAndUserId(UUID id, UUID userId);

    Optional<Address> findFirstByUserIdAndIsDefaultTrue(UUID userId);

    /** Most recently created address for a user (used for auto-promote on default delete). */
    Optional<Address> findFirstByUserIdOrderByCreatedAtDesc(UUID userId);

    long countByUserId(UUID userId);

    /** Bulk demote — demotes ALL defaults for a user. Use inside @Transactional. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("UPDATE Address a SET a.isDefault = false WHERE a.user.id = :userId AND a.isDefault = true")
    int demoteAllDefaultsForUser(@Param("userId") UUID userId);
}
