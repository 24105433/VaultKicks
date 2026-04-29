package com.vaultkicks.service;

/**
 * Thrown when DFD P3.3 atomic check fails (FR-024, IC-01).
 */
public class InsufficientStockException extends RuntimeException {

    public InsufficientStockException(String message) {
        super(message);
    }
}
