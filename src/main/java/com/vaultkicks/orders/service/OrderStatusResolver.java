package com.vaultkicks.orders.service;

import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.orders.entity.Order;
import com.vaultkicks.orders.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderStatusResolver {

    private final OrderRepository orderRepository;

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
     */
    @Transactional
    public OrderStatus resolveAndPersistIfChanged(Order order) {
        OrderStatus resolved = resolveCurrentStatus(order);
        if (order.getStatus() != OrderStatus.CANCELLED && order.getStatus() != resolved) {
            order.setStatus(resolved);
            orderRepository.save(order);
        }
        return resolved;
    }
}
