package com.vaultkicks.orders.service;

import com.vaultkicks.address.entity.Address;
import com.vaultkicks.common.exception.UnsupportedShippingRegionException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.Set;

@Service
public class ShippingFeeCalculator {

    /**
     * Tier A (FR-080): cities after {@link #normalizeCity(String)} — no spaces, hyphens, or
     * trailing {@code city} suffix.
     */
    private static final Set<String> FREE_SHIPPING_CITIES_NORMALIZED = Set.of(
            "cebu",
            "mandaue",
            "lapulapu",
            "talisay",
            "minglanilla",
            "consolacion");

    private static final BigDecimal FLAT_RATE = new BigDecimal("100.00");
    private static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("5000.00");

    /**
     * Returns shipping fee and a tier label for analytics/display.
     *
     * <p>Precedence (FR-080 vs FR-082): free-shipping city is checked before the ₱5,000 threshold,
     * so Tier A addresses always report {@code FREE_CITY} even when the threshold would also waive
     * shipping (customer-visible price is the same).
     */
    public ShippingQuote quote(Address address, BigDecimal subtotal) {
        String provinceNorm = normalize(address.getProvince());
        if (!"cebu".equals(provinceNorm)) {
            throw new UnsupportedShippingRegionException();
        }
        BigDecimal sub = subtotal != null ? subtotal : BigDecimal.ZERO;
        if (FREE_SHIPPING_CITIES_NORMALIZED.contains(normalizeCity(address.getCity()))) {
            return new ShippingQuote(BigDecimal.ZERO, "FREE_CITY");
        }
        if (sub.compareTo(FREE_SHIPPING_THRESHOLD) >= 0) {
            return new ShippingQuote(BigDecimal.ZERO, "FREE_THRESHOLD");
        }
        return new ShippingQuote(FLAT_RATE, "FLAT_RATE");
    }

    private static String normalize(String s) {
        if (s == null) {
            return "";
        }
        return s.trim().toLowerCase(Locale.ROOT);
    }

    private static String normalizeCity(String city) {
        if (city == null) {
            return "";
        }
        String lower = city.trim().toLowerCase(Locale.ROOT);
        if (lower.endsWith(" city")) {
            lower = lower.substring(0, lower.length() - " city".length()).trim();
        }
        return lower.replaceAll("[\\s-]+", "");
    }
}
