package com.vaultkicks.orders.service;

import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.catalog.entity.Product;
import com.vaultkicks.catalog.entity.ProductImage;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.catalog.repository.SizeVariantRepository;
import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.common.exception.OrderNotCancellableException;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import com.vaultkicks.orders.dto.OrderDetailResponse;
import com.vaultkicks.orders.dto.OrderSummaryResponse;
import com.vaultkicks.orders.entity.Order;
import com.vaultkicks.orders.entity.OrderItem;
import com.vaultkicks.orders.entity.Payment;
import com.vaultkicks.orders.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final SizeVariantRepository sizeVariantRepository;
    private final OrderStatusResolver orderStatusResolver;

    @Transactional
    public Page<OrderSummaryResponse> getOrders(String userEmail, Pageable pageable) {
        UUID userId = resolveUserId(userEmail);
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable)
                .map(order -> {
                    orderStatusResolver.resolveAndPersistIfChanged(order);
                    return toSummary(order);
                });
    }

    @Transactional
    public OrderDetailResponse getOrder(String userEmail, UUID orderId) {
        UUID userId = resolveUserId(userEmail);
        Order order = orderRepository.findWithDetailsById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        if (!order.getUser().getId().equals(userId)) {
            throw new ResourceNotFoundException("Order not found: " + orderId);
        }
        orderStatusResolver.resolveAndPersistIfChanged(order);
        return toDetailResponse(order);
    }

    @Transactional
    public OrderDetailResponse cancelOrder(String userEmail, UUID orderId) {
        UUID userId = resolveUserId(userEmail);
        Order order = orderRepository.findWithDetailsById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        if (!order.getUser().getId().equals(userId)) {
            throw new ResourceNotFoundException("Order not found: " + orderId);
        }

        orderStatusResolver.resolveAndPersistIfChanged(order);

        if (order.getStatus() != OrderStatus.PAID) {
            throw new OrderNotCancellableException(order.getStatus());
        }

        order.setStatus(OrderStatus.CANCELLED);
        order.setCancelledAt(LocalDateTime.now());

        for (OrderItem item : order.getItems()) {
            SizeVariant variant = item.getSizeVariant();
            variant.setCommittedQty(variant.getCommittedQty() - item.getQuantity());
            sizeVariantRepository.save(variant);
        }

        orderRepository.save(order);
        log.info("Order CANCELLED by customer [orderId={}, userId={}]", order.getId(), userId);

        return toDetailResponse(order);
    }

    // ---------- Helpers ----------

    private UUID resolveUserId(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found: " + email))
                .getId();
    }

    private OrderSummaryResponse toSummary(Order order) {
        int itemCount = order.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
        return new OrderSummaryResponse(
                order.getId(),
                order.getStatus(),
                order.getTotalAmount(),
                itemCount,
                order.getCreatedAt(),
                order.getPaidAt()
        );
    }

    // Public so AdminOrderService can reuse the same detail-mapping logic
    // without duplicating it (admin endpoints skip the ownership check).
    public OrderDetailResponse toDetailResponse(Order order) {
        List<OrderDetailResponse.OrderItemDetail> items = order.getItems().stream()
                .map(this::toItemDetail)
                .sorted(Comparator.comparing(OrderDetailResponse.OrderItemDetail::productSku))
                .toList();

        List<OrderDetailResponse.PaymentAttempt> payments = order.getPayments().stream()
                .map(this::toPaymentAttempt)
                .sorted(Comparator.comparing(OrderDetailResponse.PaymentAttempt::createdAt).reversed())
                .toList();

        return new OrderDetailResponse(
                order.getId(),
                order.getStatus(),
                order.getSubtotalAmount(),
                order.getShippingFee(),
                order.getTotalAmount(),
                order.getShippingAddressSnapshot(),
                order.getCreatedAt(),
                order.getPaidAt(),
                order.getCancelledAt(),
                items,
                payments
        );
    }

    private OrderDetailResponse.OrderItemDetail toItemDetail(OrderItem item) {
        SizeVariant variant = item.getSizeVariant();
        var colorway = variant.getColorway();
        Product product = colorway.getProduct();
        String primaryImage = colorway.getImages().stream()
                .min(Comparator.comparingInt(ProductImage::getSortOrder))
                .map(ProductImage::getImageUrl)
                .orElse(null);

        return new OrderDetailResponse.OrderItemDetail(
                item.getId(),
                variant.getId(),
                product.getId(),
                colorway.getSku(),
                product.getBrand().getName(),
                product.getModel(),
                colorway.getName(),
                variant.getSizeLabel(),
                primaryImage,
                item.getQuantity(),
                item.getUnitPriceAtPurchase(),
                item.getLineTotal()
        );
    }

    private OrderDetailResponse.PaymentAttempt toPaymentAttempt(Payment payment) {
        return new OrderDetailResponse.PaymentAttempt(
                payment.getId(),
                payment.getStatus(),
                payment.getAmount(),
                payment.getMockTransactionId(),
                payment.getCreatedAt()
        );
    }
}
