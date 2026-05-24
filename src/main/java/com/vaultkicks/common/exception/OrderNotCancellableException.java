package com.vaultkicks.common.exception;

import com.vaultkicks.common.enums.OrderStatus;
import lombok.Getter;

@Getter
public class OrderNotCancellableException extends RuntimeException {

    private final OrderStatus currentStatus;

    public OrderNotCancellableException(OrderStatus currentStatus) {
        super("Order can only be cancelled within 1 hour of payment");
        this.currentStatus = currentStatus;
    }
}
