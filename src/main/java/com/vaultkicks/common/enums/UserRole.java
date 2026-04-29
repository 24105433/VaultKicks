package com.vaultkicks.common.enums;

public enum UserRole {
    CUSTOMER,
    ADMIN;

    public String authority() {
        return "ROLE_" + name();
    }
}
