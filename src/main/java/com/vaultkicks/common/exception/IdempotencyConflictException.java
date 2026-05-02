package com.vaultkicks.common.exception;

/**
 * Thrown when a checkout request arrives with an idempotency key that already
 * exists but the request payload differs from the original request.
 *
 * Per IC-06: same key + same payload returns the original order (200 OK).
 * Same key + different payload is a client bug → 409 Conflict.
 */
public class IdempotencyConflictException extends RuntimeException {
    public IdempotencyConflictException(String message) {
        super(message);
    }
}
