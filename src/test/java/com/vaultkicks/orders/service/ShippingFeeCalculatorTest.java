package com.vaultkicks.orders.service;

import com.vaultkicks.address.entity.Address;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.common.enums.UserRole;
import com.vaultkicks.common.exception.UnsupportedShippingRegionException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DisplayName("ShippingFeeCalculator")
class ShippingFeeCalculatorTest {

    private final ShippingFeeCalculator calculator = new ShippingFeeCalculator();

    @ParameterizedTest
    @ValueSource(
            strings = {
                "cebu city", "mandaue city", "lapu-lapu city",
                "talisay city", "minglanilla", "consolacion"
            })
    @DisplayName("Tier A free cities return ₱0 and FREE_CITY")
    void freeCity_tierA(String city) {
        Address a = address("Cebu", city);
        ShippingQuote q = calculator.quote(a, BigDecimal.valueOf(2000));
        assertThat(q.fee()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(q.tier()).isEqualTo("FREE_CITY");
    }

    @ParameterizedTest(name = "[{index}] {2}: city=''{0}'' province={1}")
    @MethodSource("freeCityNameVariants")
    @DisplayName("Tier A: city name variants still match FREE_CITY")
    void freeCity_nameVariants_tierA(String city, String province, String reason) {
        Address a = address(province, city);
        ShippingQuote q = calculator.quote(a, BigDecimal.valueOf(2000));
        assertThat(q.fee()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(q.tier()).isEqualTo("FREE_CITY");
    }

    static Stream<Arguments> freeCityNameVariants() {
        return Stream.of(
                Arguments.of("Mandaue", "Cebu", "No City suffix (reported bug)"),
                Arguments.of("mandaue", "Cebu", "Lowercase, no suffix"),
                Arguments.of("MANDAUE", "Cebu", "Uppercase, no suffix"),
                Arguments.of("  Mandaue  ", "Cebu", "Leading/trailing whitespace"),
                Arguments.of("Mandaue City", "Cebu", "Canonical form regression"),
                Arguments.of("Cebu", "Cebu", "Cebu City abbreviated"),
                Arguments.of("Lapu-Lapu", "Cebu", "Hyphenated, no suffix"),
                Arguments.of("Lapu Lapu", "Cebu", "Space-separated"),
                Arguments.of("Lapulapu", "Cebu", "Concatenated"),
                Arguments.of("Talisay", "Cebu", "No suffix"));
    }

    @ParameterizedTest(name = "[{index}] {2}: city=''{0}'' province={1}")
    @MethodSource("nonFreeCebuCities")
    @DisplayName("Tier B: non-free Cebu municipalities stay FLAT_RATE")
    void nonFreeCity_inCebu_flatRate(String city, String province, String reason) {
        Address a = address(province, city);
        ShippingQuote q = calculator.quote(a, BigDecimal.valueOf(4999));
        assertThat(q.fee()).isEqualByComparingTo(new BigDecimal("100.00"));
        assertThat(q.tier()).isEqualTo("FLAT_RATE");
    }

    static Stream<Arguments> nonFreeCebuCities() {
        return Stream.of(
                Arguments.of("Carcar", "Cebu", "Outside free zone"),
                Arguments.of("Toledo", "Cebu", "Outside free zone"));
    }

    @Test
    @DisplayName("Case and whitespace normalization for Cebu City")
    void caseInsensitiveCebuCity() {
        assertQuoteZero("CEBU CITY");
        assertQuoteZero("cebu city");
        assertQuoteZero("  Cebu City  ");
    }

    private void assertQuoteZero(String city) {
        Address a = address("Cebu", city);
        ShippingQuote q = calculator.quote(a, BigDecimal.valueOf(4999));
        assertThat(q.fee()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(q.tier()).isEqualTo("FREE_CITY");
    }

    @Test
    @DisplayName("Carcar below threshold: ₱100 FLAT_RATE")
    void carcar_flatRate() {
        Address a = address("Cebu", "Carcar");
        ShippingQuote q = calculator.quote(a, BigDecimal.valueOf(4999));
        assertThat(q.fee()).isEqualByComparingTo(new BigDecimal("100.00"));
        assertThat(q.tier()).isEqualTo("FLAT_RATE");
    }

    @Test
    @DisplayName("Carcar at ₱5,000: free via FREE_THRESHOLD")
    void carcar_threshold5000() {
        Address a = address("Cebu", "Carcar");
        ShippingQuote q = calculator.quote(a, BigDecimal.valueOf(5000));
        assertThat(q.fee()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(q.tier()).isEqualTo("FREE_THRESHOLD");
    }

    @Test
    @DisplayName("Carcar above ₱5,000: still free via threshold")
    void carcar_threshold5000_01() {
        Address a = address("Cebu", "Carcar");
        ShippingQuote q = calculator.quote(a, new BigDecimal("5000.01"));
        assertThat(q.fee()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(q.tier()).isEqualTo("FREE_THRESHOLD");
    }

    @Test
    @DisplayName("Non-Cebu province throws at any subtotal")
    void bohol_rejected() {
        Address a = address("Bohol", "Tagbilaran");
        assertThatThrownBy(() -> calculator.quote(a, BigDecimal.valueOf(99999)))
                .isInstanceOf(UnsupportedShippingRegionException.class);
    }

    @Test
    @DisplayName("Cebu City at ₱5,000: FREE_CITY wins over threshold (tier label)")
    void cebuCity_at5000_prefersFreeCityTier() {
        Address a = address("Cebu", "Cebu City");
        ShippingQuote q = calculator.quote(a, BigDecimal.valueOf(5000));
        assertThat(q.fee()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(q.tier()).isEqualTo("FREE_CITY");
    }

    private static Address address(String province, String city) {
        User u = User.builder()
                .email("x@test.com")
                .passwordHash("x")
                .role(UserRole.CUSTOMER)
                .firstName("T")
                .lastName("T")
                .active(true)
                .build();
        return Address.builder()
                .user(u)
                .recipientName("R")
                .phone("1")
                .addressLine1("Line")
                .city(city)
                .province(province)
                .zipCode("6000")
                .country("PH")
                .isDefault(true)
                .build();
    }
}
