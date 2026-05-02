package com.vaultkicks.common.exception;

public class EmptyCartException extends RuntimeException {
    public EmptyCartException() {
        super("Cart is empty — nothing to checkout");
    }
}
