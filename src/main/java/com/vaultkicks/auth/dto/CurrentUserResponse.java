package com.vaultkicks.auth.dto;

import com.vaultkicks.common.enums.UserRole;

import java.util.UUID;

public record CurrentUserResponse(
    UUID id,
    String email,
    String firstName,
    String lastName,
    UserRole role,
    boolean active
) {}
