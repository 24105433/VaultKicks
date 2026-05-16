package com.vaultkicks.orders.dto;

import java.math.BigDecimal;

public record QuoteShippingResponse(
        BigDecimal subtotal,
        BigDecimal shippingFee,
        BigDecimal total,
        String tier,
        String city
) {}
