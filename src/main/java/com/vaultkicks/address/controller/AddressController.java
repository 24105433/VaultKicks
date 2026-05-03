package com.vaultkicks.address.controller;

import com.vaultkicks.address.dto.AddressRequest;
import com.vaultkicks.address.dto.AddressResponse;
import com.vaultkicks.address.service.AddressService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/addresses")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class AddressController {

    private final AddressService addressService;

    @GetMapping
    public List<AddressResponse> list(Authentication authentication) {
        return addressService.listAddresses(authentication.getName());
    }

    @PostMapping
    public ResponseEntity<AddressResponse> create(
            @Valid @RequestBody AddressRequest request,
            Authentication authentication) {
        AddressResponse response = addressService.createAddress(authentication.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PutMapping("/{id}")
    public AddressResponse update(
            @PathVariable UUID id,
            @Valid @RequestBody AddressRequest request,
            Authentication authentication) {
        return addressService.updateAddress(authentication.getName(), id, request);
    }

    @PostMapping("/{id}/set-default")
    public AddressResponse setDefault(
            @PathVariable UUID id,
            Authentication authentication) {
        return addressService.setDefault(authentication.getName(), id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable UUID id,
            Authentication authentication) {
        addressService.deleteAddress(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }
}
