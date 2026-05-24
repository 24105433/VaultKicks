package com.vaultkicks.orders.service;

import com.vaultkicks.auth.entity.User;
import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import com.vaultkicks.orders.dto.AdminOrderSummaryResponse;
import com.vaultkicks.orders.dto.OrderDetailResponse;
import com.vaultkicks.orders.entity.Order;
import com.vaultkicks.orders.entity.OrderItem;
import com.vaultkicks.orders.repository.OrderRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdminOrderService {

    private final OrderRepository orderRepository;
    private final OrderService orderService;
    private final OrderStatusResolver orderStatusResolver;

    /**
     * Lists all orders across all users with optional filters.
     *
     * @param status         filter by exact status (nullable)
     * @param email          partial customer email match, case-insensitive (nullable)
     * @param orderIdPrefix  case-insensitive prefix of the order UUID (nullable)
     * @param pageable       pagination + sort
     */
    @Transactional
    public Page<AdminOrderSummaryResponse> listAllOrders(
            OrderStatus status,
            String email,
            String orderIdPrefix,
            Pageable pageable) {

        Specification<Order> spec = buildSpecification(status, email, orderIdPrefix);
        Page<Order> page = orderRepository.findAll(spec, pageable);
        page.forEach(orderStatusResolver::resolveAndPersistIfChanged);
        return page.map(this::toAdminSummary);
    }

    /**
     * Fetches the full detail of any order — no user-ownership check.
     * Reuses {@link OrderService#toDetailResponse(Order)} so the response shape stays
     * identical to the customer-facing detail endpoint.
     */
    @Transactional
    public OrderDetailResponse getAnyOrder(UUID orderId) {
        Order order = orderRepository.findWithDetailsById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        orderStatusResolver.resolveAndPersistIfChanged(order);
        return orderService.toDetailResponse(order);
    }

    private Specification<Order> buildSpecification(
            OrderStatus status, String email, String orderIdPrefix) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            if (email != null && !email.isBlank()) {
                predicates.add(cb.like(
                        cb.lower(root.get("user").get("email")),
                        "%" + email.toLowerCase().trim() + "%"
                ));
            }

            if (orderIdPrefix != null && !orderIdPrefix.isBlank()) {
                String trimmed = orderIdPrefix.trim().toLowerCase();
                // UUID#toString is lowercase; cast id to String and prefix-match.
                predicates.add(cb.like(
                        cb.lower(root.get("id").as(String.class)),
                        trimmed + "%"
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    private AdminOrderSummaryResponse toAdminSummary(Order order) {
        User user = order.getUser();
        int itemCount = order.getItems() != null
                ? order.getItems().stream().mapToInt(OrderItem::getQuantity).sum()
                : 0;

        return new AdminOrderSummaryResponse(
                order.getId(),
                order.getStatus(),
                order.getTotalAmount(),
                itemCount,
                order.getCreatedAt(),
                order.getPaidAt(),
                user.getId(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.getPhoneNumber()
        );
    }
}
