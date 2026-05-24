package com.vaultkicks.orders.service;

/**
 * Result of a mock payment authorization at checkout.
 */
public record AuthorizeResult(boolean authorized, String transactionId, String errorCode) {

    public static AuthorizeResult success(String transactionId) {
        return new AuthorizeResult(true, transactionId, null);
    }

    public static AuthorizeResult failure(String errorCode) {
        return new AuthorizeResult(false, null, errorCode);
    }
}
