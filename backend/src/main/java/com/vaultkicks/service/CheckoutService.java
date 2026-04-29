package com.vaultkicks.service;

import com.vaultkicks.model.entity.Address;
import com.vaultkicks.model.entity.Cart;
import com.vaultkicks.model.entity.CartItem;
import com.vaultkicks.model.entity.InventoryReservation;
import com.vaultkicks.model.entity.Order;
import com.vaultkicks.model.entity.OrderItem;
import com.vaultkicks.model.entity.User;
import com.vaultkicks.model.enums.OrderStatus;
import com.vaultkicks.model.enums.PaymentStatus;
import com.vaultkicks.repository.AddressRepository;
import com.vaultkicks.repository.CartRepository;
import com.vaultkicks.repository.InventoryReservationRepository;
import com.vaultkicks.repository.OrderRepository;
import com.vaultkicks.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * Orchestrates customer checkout from DFD <strong>Customer</strong> input through Level 2 processes
 * <strong>P3.1–P3.4</strong> into persistence (<strong>Dcart</strong>, <strong>Dvar</strong>, <strong>Dres</strong>, <strong>Dord</strong>).
 * <p>
 * P3.2 (FR-021) — subtotal / shipping / total.<br>
 * P3.3–P3.4 — delegated to {@link StockService} + order + reservation linkage.<br>
 * P3.5 — use {@link StockService#releaseReservation(UUID, com.vaultkicks.model.enums.ReservationStatus)} on failure paths.
 */
@Service
public class CheckoutService {

    private final UserRepository userRepository;
    private final AddressRepository addressRepository;
    private final CartRepository cartRepository;
    private final OrderRepository orderRepository;
    private final InventoryReservationRepository reservationRepository;
    private final StockService stockService;

    private final int reservationTtlMinutes;

    public CheckoutService(UserRepository userRepository,
                           AddressRepository addressRepository,
                           CartRepository cartRepository,
                           OrderRepository orderRepository,
                           InventoryReservationRepository reservationRepository,
                           StockService stockService,
                           @Value("${vaultkicks.reservation.ttl-minutes:10}") int reservationTtlMinutes) {
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
        this.cartRepository = cartRepository;
        this.orderRepository = orderRepository;
        this.reservationRepository = reservationRepository;
        this.stockService = stockService;
        this.reservationTtlMinutes = reservationTtlMinutes;
    }

    /**
     * End-to-end “start checkout” — creates {@link Order} {@code PENDING_PAYMENT} and {@link InventoryReservation} rows.
     * DFD: Customer → P3.1..P3.4 → DB.
     */
    @Transactional(rollbackFor = Exception.class)
    public CheckoutResult startCheckout(UUID userId, UUID addressId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));
        Address address = addressRepository.findById(addressId)
                .orElseThrow(() -> new IllegalArgumentException("Address not found: " + addressId));
        if (!Objects.equals(address.getUser().getId(), userId)) {
            throw new IllegalArgumentException("Address does not belong to user");
        }

        Cart cart = cartRepository.findWithItemsByUserId(userId)
                .orElseThrow(() -> new IllegalStateException("Cart is empty or missing"));
        if (cart.getItems().isEmpty()) {
            throw new IllegalStateException("Cart has no lines (P3.1)");
        }

        // DFD P3.2 — totals (simplified flat shipping; extend per FR-021 business rules)
        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem line : cart.getItems()) {
            subtotal = subtotal.add(line.getUnitPriceSnapshot().multiply(BigDecimal.valueOf(line.getQuantity())));
        }
        BigDecimal shippingFee = BigDecimal.ZERO;
        BigDecimal discount = BigDecimal.ZERO;
        BigDecimal total = subtotal.add(shippingFee).subtract(discount);

        Instant expiresAt = Instant.now().plus(Duration.ofMinutes(reservationTtlMinutes));

        List<InventoryReservation> reservations = new ArrayList<>();
        for (CartItem line : cart.getItems()) {
            InventoryReservation r = stockService.reserveStock(
                    line.getSizeVariant().getId(),
                    user,
                    line.getQuantity(),
                    expiresAt);
            reservations.add(r);
        }

        Order order = new Order();
        order.setOrderNumber("VK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        order.setUser(user);
        order.setShippingAddress(address);
        order.setStatus(OrderStatus.PENDING_PAYMENT);
        order.setPaymentStatus(PaymentStatus.PENDING);
        order.setSubtotalAmount(subtotal);
        order.setShippingFee(shippingFee);
        order.setDiscountAmount(discount);
        order.setTotalAmount(total);

        for (CartItem line : cart.getItems()) {
            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setProduct(line.getSizeVariant().getProduct());
            oi.setSizeVariant(line.getSizeVariant());
            oi.setQuantity(line.getQuantity());
            oi.setUnitPriceSnapshot(line.getUnitPriceSnapshot());
            oi.setUnitPrice(line.getUnitPriceSnapshot());
            oi.setLineTotal(line.getUnitPriceSnapshot().multiply(BigDecimal.valueOf(line.getQuantity())));
            oi.immutableSnapshot();
            order.getItems().add(oi);
        }

        order = orderRepository.save(order);

        for (InventoryReservation r : reservations) {
            r.setOrder(order);
        }
        reservationRepository.saveAll(reservations);

        return new CheckoutResult(order.getId(), order.getOrderNumber(), expiresAt, reservations.size());
    }

    public record CheckoutResult(UUID orderId, String orderNumber, Instant reservationExpiresAt, int reservationCount) {
    }
}
