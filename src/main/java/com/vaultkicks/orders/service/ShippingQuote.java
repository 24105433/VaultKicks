package com.vaultkicks.orders.service;

import java.math.BigDecimal;

public record ShippingQuote(BigDecimal fee, String tier) {}
