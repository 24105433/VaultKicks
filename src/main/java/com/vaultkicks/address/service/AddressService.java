package com.vaultkicks.address.service;

import com.vaultkicks.address.dto.AddressRequest;
import com.vaultkicks.address.dto.AddressResponse;
import com.vaultkicks.address.entity.Address;
import com.vaultkicks.address.repository.AddressRepository;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * CRUD on user addresses, with default-tracking logic enforced in the service
 * layer (MySQL has no partial unique index for "at most one default per user").
 *
 * Default-change methods are @Transactional so the demote-then-promote pair
 * either both happen or neither does.
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class AddressService {

    private final AddressRepository addressRepository;
    private final UserRepository userRepository;

    public List<AddressResponse> listAddresses(String userEmail) {
        User user = loadUser(userEmail);
        return addressRepository.findAllByUserId(user.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    public AddressResponse createAddress(String userEmail, AddressRequest request) {
        User user = loadUser(userEmail);
        long existingCount = addressRepository.countByUserId(user.getId());
        boolean shouldBeDefault = existingCount == 0
                || Boolean.TRUE.equals(request.makeDefault());

        if (shouldBeDefault && existingCount > 0) {
            addressRepository.demoteAllDefaultsForUser(user.getId());
        }

        Address address = Address.builder()
                .user(user)
                .label(request.label())
                .recipientName(request.recipientName())
                .phone(request.phone())
                .addressLine1(request.addressLine1())
                .addressLine2(request.addressLine2())
                .city(request.city())
                .province(request.province())
                .zipCode(request.zipCode())
                .country("PH")
                .isDefault(shouldBeDefault)
                .build();
        address = addressRepository.save(address);
        log.info("Address created [userId={}, addressId={}, default={}]",
                user.getId(), address.getId(), shouldBeDefault);
        return toResponse(address);
    }

    public AddressResponse updateAddress(String userEmail, UUID addressId, AddressRequest request) {
        User user = loadUser(userEmail);
        Address address = addressRepository.findByIdAndUserId(addressId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));

        boolean shouldBeDefault = Boolean.TRUE.equals(request.makeDefault());
        if (shouldBeDefault && !address.isDefault()) {
            addressRepository.demoteAllDefaultsForUser(user.getId());
            address.setDefault(true);
        }

        address.setLabel(request.label());
        address.setRecipientName(request.recipientName());
        address.setPhone(request.phone());
        address.setAddressLine1(request.addressLine1());
        address.setAddressLine2(request.addressLine2());
        address.setCity(request.city());
        address.setProvince(request.province());
        address.setZipCode(request.zipCode());

        address = addressRepository.save(address);
        log.info("Address updated [userId={}, addressId={}]", user.getId(), addressId);
        return toResponse(address);
    }

    public AddressResponse setDefault(String userEmail, UUID addressId) {
        User user = loadUser(userEmail);
        Address address = addressRepository.findByIdAndUserId(addressId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));
        if (address.isDefault()) {
            return toResponse(address);
        }
        addressRepository.demoteAllDefaultsForUser(user.getId());
        address.setDefault(true);
        addressRepository.save(address);
        log.info("Address set default [userId={}, addressId={}]", user.getId(), addressId);
        return toResponse(address);
    }

    public void deleteAddress(String userEmail, UUID addressId) {
        User user = loadUser(userEmail);
        Address address = addressRepository.findByIdAndUserId(addressId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));
        boolean wasDefault = address.isDefault();
        addressRepository.delete(address);
        addressRepository.flush();

        // If we just deleted the default and there are still others, promote
        // the most recently created remaining address.
        if (wasDefault) {
            addressRepository.findFirstByUserIdOrderByCreatedAtDesc(user.getId())
                    .ifPresent(promoted -> {
                        promoted.setDefault(true);
                        addressRepository.save(promoted);
                        log.info("Default auto-promoted after delete [userId={}, addressId={}]",
                                user.getId(), promoted.getId());
                    });
        }
        log.info("Address deleted [userId={}, addressId={}, wasDefault={}]",
                user.getId(), addressId, wasDefault);
    }

    /**
     * Look up an address that belongs to the user. Used by CheckoutService.
     * Throws ResourceNotFoundException if the address doesn't exist or doesn't belong to this user
     */
    public Address requireOwnedAddress(String userEmail, UUID addressId) {
        User user = loadUser(userEmail);
        return addressRepository.findByIdAndUserId(addressId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));
    }

    /**
     * Format an address into the multi-line snapshot string we save on the order.
     * <pre>
     * Recipient · Phone
     * Line1[, Line2]
     * City, Province ZIP
     * PH
     * </pre>
     */
    public static String formatSnapshot(Address a) {
        StringBuilder line2 = new StringBuilder(a.getAddressLine1());
        if (a.getAddressLine2() != null && !a.getAddressLine2().isBlank()) {
            line2.append(", ").append(a.getAddressLine2());
        }
        return String.join("\n",
                a.getRecipientName() + " · " + a.getPhone(),
                line2.toString(),
                a.getCity() + ", " + a.getProvince() + " " + a.getZipCode(),
                a.getCountry()
        );
    }

    private User loadUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private AddressResponse toResponse(Address a) {
        return new AddressResponse(
                a.getId(),
                a.getLabel(),
                a.getRecipientName(),
                a.getPhone(),
                a.getAddressLine1(),
                a.getAddressLine2(),
                a.getCity(),
                a.getProvince(),
                a.getZipCode(),
                a.getCountry(),
                a.isDefault(),
                a.getCreatedAt()
        );
    }
}
