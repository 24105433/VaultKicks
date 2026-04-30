package com.vaultkicks.auth.dto;

import com.vaultkicks.common.enums.UserRole;

import java.time.LocalDateTime;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String email,
        String firstName,
        String lastName,
        String phoneNumber,
        UserRole role,
        boolean active,
        LocalDateTime createdAt
) {}
