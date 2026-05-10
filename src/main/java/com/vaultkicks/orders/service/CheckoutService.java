package com.vaultkicks.orders.service;

import com.vaultkicks.address.entity.Address;
import com.vaultkicks.address.service.AddressService;
import com.vaultkicks.auth.entity.User;
import com.vaultkicks.auth.repository.UserRepository;
import com.vaultkicks.cart.entity.Cart;
import com.vaultkicks.cart.entity.CartItem;
import com.vaultkicks.cart.repository.CartRepository;
import com.vaultkicks.catalog.entity.SizeVariant;
import com.vaultkicks.catalog.repository.SizeVariantRepository;
import com.vaultkicks.common.enums.OrderStatus;
import com.vaultkicks.common.enums.PaymentStatus;
import com.vaultkicks.common.enums.ReservationStatus;
import com.vaultkicks.common.exception.EmptyCartException;
import com.vaultkicks.common.exception.IdempotencyConflictException;
import com.vaultkicks.common.exception.InsufficientStockException;
import com.vaultkicks.common.exception.OrderNotPayableException;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import com.vaultkicks.orders.dto.InitiateCheckoutResponse;
import com.vaultkicks.orders.dto.PayOrderResponse;
import com.vaultkicks.orders.entity.Order;
import com.vaultkicks.orders.entity.OrderItem;
import com.vaultkicks.orders.entity.Payment;
import com.vaultkicks.orders.entity.Reservation;
import com.vaultkicks.orders.repository.OrderRepository;
import com.vaultkicks.orders.repository.PaymentRepository;
import com.vaultkicks.orders.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Reservation lifecycle and mock payment processing.
 *
 * <p>IC-01: Reservation locking via SizeVariantRepository.findByIdForUpdate
 * (issues SELECT ... FOR UPDATE on InnoDB).
 *
 * <p>IC-04: Payment-order consistency via single {@code @Transactional} method on payOrder.
 * Mock payment is in-process so this is sufficient. Real Stripe would
 * require a saga or outbox pattern.
 *
 * <p>IC-06: Idempotency via orders.idempotency_key UNIQUE constraint.
 */
@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class CheckoutService {

    private static final int RESERVATION_TTL_MINUTES = 15;

    private final CartRepository cartRepository;
    private final SizeVariantRepository sizeVariantRepository;
    private final OrderRepository orderRepository;
    private final ReservationRepository reservationRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final AddressService addressService;
    private final MockPaymentService paymentService;

    /**
     * Customer initiates checkout. Reserves stock, creates a PENDING_PAYMENT order,
     * clears the cart. Idempotent on (idempotencyKey).
     */
    public InitiateCheckoutResponse initiateCheckout(
            String userEmail, UUID idempotencyKey, UUID addressId) {
        User user = loadUser(userEmail);

        // Idempotency check FIRST — before any locks.
        var existing = orderRepository.findByIdempotencyKey(idempotencyKey);
        if (existing.isPresent()) {
            Order existingOrder = existing.get();
            // Same key + same user = return existing order.
            // Same key + different user = treat as conflict (a client bug or a stolen key).
            if (!existingOrder.getUser().getId().equals(user.getId())) {
                throw new IdempotencyConflictException(
                        "Idempotency key already used by a different user");
            }
            log.info("Idempotent replay [user={}, key={}, orderId={}]",
                    userEmail, idempotencyKey, existingOrder.getId());
            return toInitiateResponse(existingOrder);
        }

        Address address = addressService.requireOwnedAddress(userEmail, addressId);
        String shippingAddressSnapshot = AddressService.formatSnapshot(address);

        // Load cart (with items + variants eagerly — see CartRepository @EntityGraph).
        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseThrow(EmptyCartException::new);
        if (cart.getItems().isEmpty()) {
            throw new EmptyCartException();
        }

        // Reserve stock for every cart item. Lock variants one at a time.
        // The lock ordering is whatever the cart iterator gives us — for richer
        // deadlock prevention later, we'd sort by variant ID. Not needed at this scale.
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = now.plusMinutes(RESERVATION_TTL_MINUTES);

        Order order = Order.builder()
                .user(user)
                .status(OrderStatus.PENDING_PAYMENT)
                .totalAmount(BigDecimal.ZERO)   // recomputed below
                .shippingAddressSnapshot(shippingAddressSnapshot)
                .idempotencyKey(idempotencyKey)
                .items(new HashSet<>())
                .reservations(new HashSet<>())
                .payments(new HashSet<>())
                .build();

        BigDecimal runningTotal = BigDecimal.ZERO;
        List<InsufficientStockException.StockProblem> problems = new ArrayList<>();

        for (CartItem cartItem : cart.getItems()) {
            UUID variantId = cartItem.getSizeVariant().getId();
            int requested = cartItem.getQuantity();

            // Acquire pessimistic lock on the variant row.
            SizeVariant variant = sizeVariantRepository.findByIdForUpdate(variantId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Size variant disappeared during checkout: " + variantId));

            // IC-03 re-check at checkout — catalog state may have changed since add-to-cart.
            if (!variant.isActive() || !variant.getColorway().getProduct().isPurchasable()) {
                problems.add(new InsufficientStockException.StockProblem(
                        variantId, requested, 0));
                continue;
            }

            // Inline expiry: clean up stale ACTIVE reservations on this variant.
            List<Reservation> expiredHolds =
                    reservationRepository.findExpiredActiveBySizeVariant(variantId, now);
            if (!expiredHolds.isEmpty()) {
                int releasedQty = expiredHolds.stream().mapToInt(Reservation::getQuantity).sum();
                List<UUID> ids = expiredHolds.stream().map(Reservation::getId).toList();
                reservationRepository.markExpired(ids);
                variant.setCommittedQty(variant.getCommittedQty() - releasedQty);
                log.info("Released expired holds [variant={}, count={}, qty={}]",
                        variantId, expiredHolds.size(), releasedQty);
            }

            int available = variant.getStockOnHand() - variant.getCommittedQty();
            if (available < requested) {
                problems.add(new InsufficientStockException.StockProblem(
                        variantId, requested, Math.max(available, 0)));
                continue;
            }

            // Reserve.
            variant.setCommittedQty(variant.getCommittedQty() + requested);
            sizeVariantRepository.save(variant);

            Reservation reservation = Reservation.builder()
                    .sizeVariant(variant)
                    .order(order)
                    .quantity(requested)
                    .status(ReservationStatus.ACTIVE)
                    .expiresAt(expiresAt)
                    .build();
            order.getReservations().add(reservation);

            // Snapshot price + create order item.
            BigDecimal unitPrice = variant.effectivePrice();
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(requested));
            runningTotal = runningTotal.add(lineTotal);

            OrderItem orderItem = OrderItem.builder()
                    .order(order)
                    .sizeVariant(variant)
                    .quantity(requested)
                    .unitPriceAtPurchase(unitPrice)
                    .lineTotal(lineTotal)
                    .build();
            order.getItems().add(orderItem);
        }

        // If any item had a problem, roll back the whole transaction.
        if (!problems.isEmpty()) {
            throw new InsufficientStockException(problems);
        }

        order.setTotalAmount(runningTotal);

        // Persist order. The DB UNIQUE constraint on idempotency_key is the safety net
        // for the race where two concurrent requests both passed the lookup above.
        Order saved;
        try {
            saved = orderRepository.save(order);
        } catch (DataIntegrityViolationException e) {
            // Another request with the same key won the race. Re-fetch and return it.
            log.info("Idempotency race detected — re-fetching existing order [key={}]", idempotencyKey);
            saved = orderRepository.findByIdempotencyKey(idempotencyKey)
                    .orElseThrow(() -> new IllegalStateException(
                            "Idempotency race but no existing order found", e));
            return toInitiateResponse(saved);
        }

        // Clear the cart.
        cart.getItems().clear();
        cartRepository.save(cart);

        log.info("Checkout initiated [user={}, orderId={}, total={}, items={}]",
                userEmail, saved.getId(), runningTotal, saved.getItems().size());

        return toInitiateResponse(saved);
    }

    /**
     * Customer pays a PENDING_PAYMENT order. Atomically:
     * <ul>
     *   <li>Verify order ownership and state</li>
     *   <li>Verify reservations haven't expired (if any have, fail the order)</li>
     *   <li>Charge mock payment</li>
     *   <li>On success: mark Order PAID, mark reservations CONSUMED, set paid_at</li>
     *   <li>On failure: mark Order FAILED, decrement committed_qty, mark reservations EXPIRED</li>
     * </ul>
     */
    public PayOrderResponse payOrder(String userEmail, UUID orderId) {
        User user = loadUser(userEmail);

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        if (!order.getUser().getId().equals(user.getId())) {
            // Hide existence from non-owners.
            throw new ResourceNotFoundException("Order not found: " + orderId);
        }

        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new OrderNotPayableException(order.getStatus());
        }

        // Check reservation freshness. If any have expired, fail the order before charging.
        LocalDateTime now = LocalDateTime.now();
        Set<Reservation> activeReservations = new HashSet<>();
        for (Reservation r : order.getReservations()) {
            if (r.getStatus() == ReservationStatus.ACTIVE && r.getExpiresAt().isAfter(now)) {
                activeReservations.add(r);
            }
        }
        if (activeReservations.size() != order.getReservations().size()
                || activeReservations.size() != order.getItems().size()) {
            // Reservations are stale. Fail the order, release any still-held qty.
            failOrderDueToExpiry(order);
            return new PayOrderResponse(
                    order.getId(),
                    OrderStatus.EXPIRED,
                    null,
                    null,
                    "RESERVATION_EXPIRED",
                    order.getTotalAmount(),
                    null
            );
        }

        // Charge.
        var result = paymentService.charge(order.getId(), order.getTotalAmount());

        Payment payment = Payment.builder()
                .order(order)
                .amount(order.getTotalAmount())
                .status(result.succeeded() ? PaymentStatus.SUCCEEDED : PaymentStatus.FAILED)
                .mockTransactionId(result.transactionId())
                .build();
        order.getPayments().add(payment);
        paymentRepository.save(payment);

        if (result.succeeded()) {
            // Consume reservations — committed_qty stays incremented permanently.
            for (Reservation r : activeReservations) {
                r.setStatus(ReservationStatus.CONSUMED);
            }
            order.setStatus(OrderStatus.PAID);
            order.setPaidAt(LocalDateTime.now());
            orderRepository.save(order);
            log.info("Order PAID [orderId={}, txId={}]", order.getId(), result.transactionId());
            return new PayOrderResponse(
                    order.getId(),
                    OrderStatus.PAID,
                    PaymentStatus.SUCCEEDED,
                    result.transactionId(),
                    null,
                    order.getTotalAmount(),
                    order.getPaidAt()
            );
        } else {
            // Release reservations and revert committed_qty.
            for (Reservation r : activeReservations) {
                r.setStatus(ReservationStatus.EXPIRED);
                SizeVariant v = r.getSizeVariant();
                v.setCommittedQty(v.getCommittedQty() - r.getQuantity());
                sizeVariantRepository.save(v);
            }
            order.setStatus(OrderStatus.FAILED);
            orderRepository.save(order);
            log.info("Order FAILED [orderId={}, errorCode={}]", order.getId(), result.errorCode());
            return new PayOrderResponse(
                    order.getId(),
                    OrderStatus.FAILED,
                    PaymentStatus.FAILED,
                    null,
                    result.errorCode(),
                    order.getTotalAmount(),
                    null
            );
        }
    }

    // ---------- Helpers ----------

    private void failOrderDueToExpiry(Order order) {
        // For any reservations still ACTIVE on this order (even if some already expired),
        // release their committed_qty and mark them EXPIRED.
        for (Reservation r : order.getReservations()) {
            if (r.getStatus() == ReservationStatus.ACTIVE) {
                SizeVariant v = r.getSizeVariant();
                v.setCommittedQty(v.getCommittedQty() - r.getQuantity());
                sizeVariantRepository.save(v);
                r.setStatus(ReservationStatus.EXPIRED);
            }
        }
        order.setStatus(OrderStatus.EXPIRED);
        orderRepository.save(order);
        log.info("Order EXPIRED due to stale reservations [orderId={}]", order.getId());
    }

    private User loadUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found: " + email));
    }

    private InitiateCheckoutResponse toInitiateResponse(Order order) {
        // Find the latest reservation expires_at for this order (they're all the same in
        // current logic, but pick max() to be safe if that ever changes).
        LocalDateTime expiresAt = order.getReservations().stream()
                .map(Reservation::getExpiresAt)
                .max(LocalDateTime::compareTo)
                .orElse(null);
        return new InitiateCheckoutResponse(
                order.getId(),
                order.getStatus(),
                order.getTotalAmount(),
                expiresAt,
                order.getIdempotencyKey()
        );
    }
}
