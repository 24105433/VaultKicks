package com.vaultkicks.common.exception;

import com.vaultkicks.common.enums.OrderStatus;

public class OrderNotPayableException extends RuntimeException {
    public OrderNotPayableException(OrderStatus currentStatus) {
        super("Order is not in a payable state. Current status: " + currentStatus);
    }
}
