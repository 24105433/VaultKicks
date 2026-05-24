package com.vaultkicks.orders.service;

import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.orders.entity.Order;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

@ExtendWith(MockitoExtension.class)
@DisplayName("OrderStatusResolver")
class OrderStatusResolverTest {

    @Mock
    private com.vaultkicks.orders.repository.OrderRepository orderRepository;

    @Mock
    private com.vaultkicks.orders.repository.PaymentRepository paymentRepository;

    @Mock
    private MockPaymentService mockPaymentService;

    private OrderStatusResolver resolver;

    @BeforeEach
    void setUp() {
        resolver = new OrderStatusResolver(orderRepository, paymentRepository, mockPaymentService);
    }

    @Test
    @DisplayName("resolver_returns_paid_when_under_1h")
    void resolver_returns_paid_when_under_1h() {
        Order order = paidOrder(OrderStatus.PAID, LocalDateTime.now().minusMinutes(30));
        assertThat(resolver.resolveCurrentStatus(order)).isEqualTo(OrderStatus.PAID);
    }

    @Test
    @DisplayName("resolver_returns_processing_at_1h_30min")
    void resolver_returns_processing_at_1h_30min() {
        Order order = paidOrder(OrderStatus.PAID, LocalDateTime.now().minusMinutes(90));
        assertThat(resolver.resolveCurrentStatus(order)).isEqualTo(OrderStatus.PROCESSING);
    }

    @Test
    @DisplayName("resolver_returns_shipped_at_3h")
    void resolver_returns_shipped_at_3h() {
        Order order = paidOrder(OrderStatus.SHIPPED, LocalDateTime.now().minusHours(3));
        assertThat(resolver.resolveCurrentStatus(order)).isEqualTo(OrderStatus.SHIPPED);
    }

    @Test
    @DisplayName("resolver_returns_delivered_at_5h")
    void resolver_returns_delivered_at_5h() {
        Order order = paidOrder(OrderStatus.PAID, LocalDateTime.now().minusHours(5));
        assertThat(resolver.resolveCurrentStatus(order)).isEqualTo(OrderStatus.DELIVERED);
    }

    @Test
    @DisplayName("terminal statuses are returned as-is")
    void terminalStatusesUnchanged() {
        Order cancelled = Order.builder().status(OrderStatus.CANCELLED).build();
        assertThat(resolver.resolveCurrentStatus(cancelled)).isEqualTo(OrderStatus.CANCELLED);

        Order pending = Order.builder().status(OrderStatus.PENDING_PAYMENT).build();
        assertThat(resolver.resolveCurrentStatus(pending)).isEqualTo(OrderStatus.PENDING_PAYMENT);
    }

    private static Order paidOrder(OrderStatus stored, LocalDateTime paidAt) {
        return Order.builder()
                .status(stored)
                .paidAt(paidAt)
                .build();
    }
}
