package com.vaultkicks.orders.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Random;
import java.util.UUID;

/**
 * Mock payment service per ASSUMP-001 (no real Stripe/PayPal integration).
 *
 * <p>Behavior:
 *
 * <ul>
 *   <li>Rolls a Random against the configured success rate.
 *   <li>On success: returns SUCCEEDED with a fake transaction ID.
 *   <li>On failure: returns FAILED with a stable error code so frontends can test the path.
 * </ul>
 *
 * <p>Configurable via:
 *
 * <ul>
 *   <li>{@code vaultkicks.payment.mock.success-rate}: 0.0 to 1.0 (default 0.9)
 *   <li>{@code vaultkicks.payment.mock.seed}: long, optional. If set, Random uses this seed
 *       for deterministic test runs.
 * </ul>
 */
@Service
@Slf4j
public class MockPaymentService {

    private final double successRate;
    private final Random random;

    public MockPaymentService(
            @Value("${vaultkicks.payment.mock.success-rate:0.9}") double successRate,
            @Value("${vaultkicks.payment.mock.seed:}") String optionalSeed) {
        if (successRate < 0.0 || successRate > 1.0) {
            throw new IllegalArgumentException(
                    "vaultkicks.payment.mock.success-rate must be between 0.0 and 1.0, got " + successRate);
        }
        this.successRate = successRate;
        Long seed = null;
        if (optionalSeed != null && !optionalSeed.isBlank()) {
            seed = Long.parseLong(optionalSeed.trim());
        }
        this.random = (seed != null) ? new Random(seed) : new Random();
        log.info("MockPaymentService initialized [successRate={}, seeded={}]", successRate, seed != null);
    }

    /**
     * Charge an order. Returns the result; caller (CheckoutService) is responsible
     * for persisting a Payment row and transitioning the Order state accordingly.
     */
    public PaymentResult charge(UUID orderId, BigDecimal amount) {
        if (amount == null || amount.signum() < 0) {
            throw new IllegalArgumentException("Payment amount must be non-negative");
        }
        boolean success = random.nextDouble() < successRate;
        if (success) {
            String txId = "mock_tx_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
            log.info("Mock payment SUCCEEDED [orderId={}, amount={}, txId={}]", orderId, amount, txId);
            return PaymentResult.success(txId);
        } else {
            log.info("Mock payment FAILED [orderId={}, amount={}]", orderId, amount);
            return PaymentResult.failure("MOCK_PAYMENT_DECLINED");
        }
    }

    /**
     * Result type — sealed-ish via static factories. No setters; immutable.
     */
    public static final class PaymentResult {
        private final boolean succeeded;
        private final String transactionId;
        private final String errorCode;

        private PaymentResult(boolean succeeded, String transactionId, String errorCode) {
            this.succeeded = succeeded;
            this.transactionId = transactionId;
            this.errorCode = errorCode;
        }

        public static PaymentResult success(String transactionId) {
            return new PaymentResult(true, transactionId, null);
        }

        public static PaymentResult failure(String errorCode) {
            return new PaymentResult(false, null, errorCode);
        }

        public boolean succeeded() {
            return succeeded;
        }

        public String transactionId() {
            return transactionId;
        }

        public String errorCode() {
            return errorCode;
        }
    }
}
