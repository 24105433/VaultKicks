package com.vaultkicks.orders.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Mock payment service per ASSUMP-001 (no real Stripe/PayMongo integration).
 *
 * <p>F14 lifecycle: authorize at checkout (100% success), capture when the cancel window closes,
 * void authorization on customer cancel within the window.
 */
@Service
@Slf4j
public class MockPaymentService {

    /**
     * Authorize funds at checkout. Mock always succeeds (100% authorize rate).
     */
    public AuthorizeResult authorize(UUID orderId, BigDecimal amount) {
        if (amount == null || amount.signum() < 0) {
            throw new IllegalArgumentException("Payment amount must be non-negative");
        }
        String txId = "mock_tx_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        log.info("Mock payment AUTHORIZED [orderId={}, amount={}, txId={}]", orderId, amount, txId);
        return AuthorizeResult.success(txId);
    }

    /**
     * Capture a previously authorized payment. Mock always succeeds.
     */
    public CaptureResult capture(String transactionId) {
        String captureId = "mock_cap_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        log.info("Mock payment CAPTURED [txId={}, captureId={}]", transactionId, captureId);
        return new CaptureResult(true, captureId);
    }

    /**
     * Void an authorization (customer cancel within the cancel window). Mock always succeeds.
     */
    public void voidAuthorization(String transactionId) {
        log.info("Mock payment authorization VOIDED [txId={}]", transactionId);
    }
}
