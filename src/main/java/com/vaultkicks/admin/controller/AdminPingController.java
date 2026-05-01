package com.vaultkicks.admin.controller;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminPingController {

    /**
     * Sanity-check endpoint that proves RBAC is working.
     * - Unauthenticated request: 401 (filter chain blocks before reaching here)
     * - Authenticated CUSTOMER: 403 (URL pattern OR method security blocks)
     * - Authenticated ADMIN: 200 with user details
     */
    @GetMapping("/ping")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> ping(Authentication authentication) {
        return Map.of(
            "message", "Admin access confirmed",
            "principal", authentication.getName(),
            "authorities", authentication.getAuthorities(),
            "timestamp", Instant.now()
        );
    }
}
