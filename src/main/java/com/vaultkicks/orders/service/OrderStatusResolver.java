package com.vaultkicks.orders.service;

import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.common.enums.PaymentStatus;
import com.vaultkicks.orders.entity.Order;
import com.vaultkicks.orders.entity.Payment;
import com.vaultkicks.orders.repository.OrderRepository;
import com.vaultkicks.orders.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Comparator;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderStatusResolver {

    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final MockPaymentService mockPaymentService;

    /**
     * Computes the effective fulfillment status from {@code paidAt} for post-payment orders.
     * Does not persist — use {@link #resolveAndPersistIfChanged(Order)} on read paths.
     */
    public OrderStatus resolveCurrentStatus(Order order) {
        OrderStatus stored = order.getStatus();

        if (stored == OrderStatus.PENDING_PAYMENT
                || stored == OrderStatus.FAILED
                || stored == OrderStatus.EXPIRED
                || stored == OrderStatus.CANCELLED
                || stored == OrderStatus.DELIVERED) {
            return stored;
        }

        if (stored == OrderStatus.PAID
                || stored == OrderStatus.PROCESSING
                || stored == OrderStatus.SHIPPED) {
            if (order.getPaidAt() == null) {
                log.warn(
                        "Order {} has status {} but paidAt is null — returning stored status",
                        order.getId(),
                        stored);
                return stored;
            }

            Duration elapsed = Duration.between(order.getPaidAt(), LocalDateTime.now());

            if (elapsed.compareTo(Duration.ofHours(1)) < 0) {
                return OrderStatus.PAID;
            }
            if (elapsed.compareTo(Duration.ofHours(2)) < 0) {
                return OrderStatus.PROCESSING;
            }
            if (elapsed.compareTo(Duration.ofHours(4)) < 0) {
                return OrderStatus.SHIPPED;
            }
            return OrderStatus.DELIVERED;
        }

        return stored;
    }

    /**
     * Resolves lazy fulfillment status and persists when it differs from the stored value.
     * Skips writes for {@link OrderStatus#CANCELLED} orders.
     * When transitioning PAID → PROCESSING, captures any AUTHORIZED payment (F14).
     */
    @Transactional
    public OrderStatus resolveAndPersistIfChanged(Order order) {
        OrderStatus stored = order.getStatus();
        OrderStatus resolved = resolveCurrentStatus(order);
        if (order.getStatus() != OrderStatus.CANCELLED && order.getStatus() != resolved) {
            if (stored == OrderStatus.PAID && resolved == OrderStatus.PROCESSING) {
                captureAuthorizedPaymentIfPresent(order);
            }
            order.setStatus(resolved);
            orderRepository.save(order);
        }
        return resolved;
    }

    private void captureAuthorizedPaymentIfPresent(Order order) {
        findLatestAuthorizedPayment(order).ifPresent(payment -> {
            CaptureResult capture = mockPaymentService.capture(payment.getMockTransactionId());
            if (capture.captured()) {
                payment.setStatus(PaymentStatus.SUCCEEDED);
                payment.setCapturedAt(LocalDateTime.now());
                paymentRepository.save(payment);
                log.info(
                        "Payment captured on cancel-window close [orderId={}, paymentId={}, captureId={}]",
                        order.getId(),
                        payment.getId(),
                        capture.captureId());
            }
        });
    }

    private static java.util.Optional<Payment> findLatestAuthorizedPayment(Order order) {
        return order.getPayments().stream()
                .filter(p -> p.getStatus() == PaymentStatus.AUTHORIZED)
                .max(Comparator.comparing(Payment::getCreatedAt));
    }
}
