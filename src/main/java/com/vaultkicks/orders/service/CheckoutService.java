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
import com.vaultkicks.common.enums.PaymentMethod;
import com.vaultkicks.common.enums.PaymentStatus;
import com.vaultkicks.common.enums.ReservationStatus;
import com.vaultkicks.common.exception.BusinessException;
import com.vaultkicks.common.exception.EmptyCartException;
import com.vaultkicks.common.exception.IdempotencyConflictException;
import com.vaultkicks.common.exception.InsufficientStockException;
import com.vaultkicks.common.exception.OrderNotPayableException;
import com.vaultkicks.common.exception.ResourceNotFoundException;
import com.vaultkicks.notification.service.EmailNotificationService;
import com.vaultkicks.orders.dto.CheckoutLineRequest;
import com.vaultkicks.orders.dto.InitiateCheckoutRequest;
import com.vaultkicks.orders.dto.InitiateCheckoutResponse;
import com.vaultkicks.orders.dto.PayOrderRequest;
import com.vaultkicks.orders.dto.PayOrderResponse;
import com.vaultkicks.orders.dto.QuoteShippingRequest;
import com.vaultkicks.orders.dto.QuoteShippingResponse;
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
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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
    private final ShippingFeeCalculator shippingFeeCalculator;
    private final EmailNotificationService emailNotificationService;

    /**
     * Customer initiates checkout. Reserves stock, creates a PENDING_PAYMENT order.
     * Idempotent on (idempotencyKey).
     *
     * <p>Cart checkout: uses saved cart lines, then clears the cart on initiate (existing behavior).
     * Express checkout: when {@code request.items()} is non-null and non-empty, builds the order
     * from those lines only; cart lines must exist with sufficient quantity. The cart is not
     * modified on initiate — matching lines are removed when the order becomes {@link OrderStatus#PAID}.
     */
    public InitiateCheckoutResponse initiateCheckout(
            String userEmail, UUID idempotencyKey, InitiateCheckoutRequest request) {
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

        List<CheckoutLineRequest> expressLines = request.items();
        if (expressLines != null && expressLines.isEmpty()) {
            throw new BusinessException(
                    "VALIDATION_FAILED",
                    "items, if provided, must include at least one line");
        }
        boolean expressCheckout = expressLines != null && !expressLines.isEmpty();

        UUID addressId = request.addressId();
        Address address = addressService.requireOwnedAddress(userEmail, addressId);
        String shippingAddressSnapshot = AddressService.formatSnapshot(address);

        final List<Map.Entry<UUID, Integer>> linesToReserve = new ArrayList<>();
        Cart cart = null;

        if (expressCheckout) {
            Map<UUID, Integer> merged = new LinkedHashMap<>();
            for (CheckoutLineRequest line : expressLines) {
                merged.merge(line.variantId(), line.quantity(), Integer::sum);
            }

            Cart expressCart = cartRepository.findByUserId(user.getId())
                    .orElseThrow(EmptyCartException::new);
            if (expressCart.getItems().isEmpty()) {
                throw new EmptyCartException();
            }
            Map<UUID, Integer> cartQtyByVariant = new HashMap<>();
            for (CartItem ci : expressCart.getItems()) {
                cartQtyByVariant.merge(ci.getSizeVariant().getId(), ci.getQuantity(), Integer::sum);
            }
            for (Map.Entry<UUID, Integer> need : merged.entrySet()) {
                int have = cartQtyByVariant.getOrDefault(need.getKey(), 0);
                if (have < need.getValue()) {
                    throw new BusinessException(
                            "VALIDATION_FAILED",
                            "Express checkout quantities must be present in your cart");
                }
            }

            for (Map.Entry<UUID, Integer> e : merged.entrySet()) {
                linesToReserve.add(e);
            }
        } else {
            cart = cartRepository.findByUserId(user.getId())
                    .orElseThrow(EmptyCartException::new);
            if (cart.getItems().isEmpty()) {
                throw new EmptyCartException();
            }
            for (CartItem cartItem : cart.getItems()) {
                linesToReserve.add(Map.entry(
                        cartItem.getSizeVariant().getId(),
                        cartItem.getQuantity()));
            }
        }

        // Fail fast for unsupported regions (FR-083) before taking stock locks — uses catalog pricing only.
        BigDecimal previewSubtotal = computeSubtotalPreview(linesToReserve);
        shippingFeeCalculator.quote(address, previewSubtotal);

        // Reserve stock for every line. Lock variants one at a time.
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = now.plusMinutes(RESERVATION_TTL_MINUTES);

        Order order = Order.builder()
                .user(user)
                .status(OrderStatus.PENDING_PAYMENT)
                .totalAmount(BigDecimal.ZERO)   // recomputed below (grand total)
                .subtotalAmount(BigDecimal.ZERO)
                .shippingFee(BigDecimal.ZERO)
                .shippingCity("")
                .shippingAddressSnapshot(shippingAddressSnapshot)
                .idempotencyKey(idempotencyKey)
                .items(new HashSet<>())
                .reservations(new HashSet<>())
                .payments(new HashSet<>())
                .build();

        BigDecimal runningTotal = BigDecimal.ZERO;
        List<InsufficientStockException.StockProblem> problems = new ArrayList<>();

        for (Map.Entry<UUID, Integer> line : linesToReserve) {
            UUID variantId = line.getKey();
            int requested = line.getValue();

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

        ShippingQuote shippingQuote = shippingFeeCalculator.quote(address, runningTotal);
        String citySnap = address.getCity() != null ? address.getCity().trim() : "";
        order.setSubtotalAmount(runningTotal);
        order.setShippingFee(shippingQuote.fee());
        order.setTotalAmount(runningTotal.add(shippingQuote.fee()));
        order.setShippingCity(citySnap);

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

        if (!expressCheckout) {
            cart.getItems().clear();
            cartRepository.save(cart);
        }

        log.info(
                "Checkout initiated [user={}, orderId={}, subtotal={}, shipping={}, total={}, items={}, express={}]",
                userEmail,
                saved.getId(),
                runningTotal,
                shippingQuote.fee(),
                saved.getTotalAmount(),
                saved.getItems().size(),
                expressCheckout);

        return toInitiateResponse(saved);
    }

    /**
     * Shipping quote for the current cart and a saved address (checkout review page).
     */
    public QuoteShippingResponse quoteShipping(String userEmail, QuoteShippingRequest request) {
        User user = loadUser(userEmail);
        Address address = addressService.requireOwnedAddress(userEmail, request.addressId());
        Cart cart = cartRepository.findByUserId(user.getId()).orElseThrow(EmptyCartException::new);
        if (cart.getItems().isEmpty()) {
            throw new EmptyCartException();
        }
        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem ci : cart.getItems()) {
            BigDecimal unit = ci.getSizeVariant().effectivePrice();
            subtotal = subtotal.add(unit.multiply(BigDecimal.valueOf(ci.getQuantity())));
        }
        ShippingQuote q = shippingFeeCalculator.quote(address, subtotal);
        String city = address.getCity() != null ? address.getCity() : "";
        return new QuoteShippingResponse(subtotal, q.fee(), subtotal.add(q.fee()), q.tier(), city);
    }

    private BigDecimal computeSubtotalPreview(List<Map.Entry<UUID, Integer>> linesToReserve) {
        BigDecimal sub = BigDecimal.ZERO;
        for (Map.Entry<UUID, Integer> line : linesToReserve) {
            UUID variantId = line.getKey();
            SizeVariant variant = sizeVariantRepository
                    .findById(variantId)
                    .orElseThrow(() -> new ResourceNotFoundException("Size variant not found: " + variantId));
            BigDecimal unitPrice = variant.effectivePrice();
            sub = sub.add(unitPrice.multiply(BigDecimal.valueOf(line.getValue())));
        }
        return sub;
    }

    /**
     * Customer pays a PENDING_PAYMENT order. Atomically:
     * <ul>
     *   <li>Verify order ownership and state</li>
     *   <li>Verify reservations haven't expired (if any have, fail the order)</li>
     *   <li>Authorize mock payment (F14: funds held, not captured until cancel window closes)</li>
     *   <li>On success: mark Order PAID, payment AUTHORIZED, mark reservations CONSUMED, set paid_at</li>
     *   <li>On failure: mark Order FAILED, decrement committed_qty, mark reservations EXPIRED</li>
     * </ul>
     */
    public PayOrderResponse payOrder(String userEmail, UUID orderId, PayOrderRequest request) {
        PaymentMethod paymentMethod = request.paymentMethod();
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
                    null,
                    "RESERVATION_EXPIRED",
                    order.getTotalAmount(),
                    null
            );
        }

        AuthorizeResult result = paymentService.authorize(order.getId(), order.getTotalAmount());

        Payment payment = Payment.builder()
                .order(order)
                .amount(order.getTotalAmount())
                .status(result.authorized() ? PaymentStatus.AUTHORIZED : PaymentStatus.FAILED)
                .paymentMethod(paymentMethod)
                .mockTransactionId(result.transactionId())
                .build();
        order.getPayments().add(payment);
        paymentRepository.save(payment);

        // Currently unreachable with mock (100% authorize success). Retained for production gateway integration.
        if (!result.authorized()) {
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
                    paymentMethod,
                    null,
                    result.errorCode(),
                    order.getTotalAmount(),
                    null
            );
        }

        // Consume reservations — committed_qty stays incremented permanently.
        for (Reservation r : activeReservations) {
            r.setStatus(ReservationStatus.CONSUMED);
        }
        order.setStatus(OrderStatus.PAID);
        order.setPaidAt(LocalDateTime.now());
        orderRepository.save(order);
        removeOrderedItemsFromCart(order);
        log.info("Order PAID (payment authorized) [orderId={}, txId={}]", order.getId(), result.transactionId());
        scheduleOrderConfirmationEmailAfterCommit(order.getId());
        return new PayOrderResponse(
                order.getId(),
                OrderStatus.PAID,
                PaymentStatus.AUTHORIZED,
                paymentMethod,
                result.transactionId(),
                null,
                order.getTotalAmount(),
                order.getPaidAt()
        );
    }

    // ---------- Helpers ----------

    /**
     * Removes cart lines matching this order's items (variant + quantity). Full-cart checkout
     * already cleared the cart on initiate, so this typically no-ops there. Express checkout
     * removes only the purchased SKUs so other cart lines remain.
     */
    private void removeOrderedItemsFromCart(Order order) {
        User owner = order.getUser();
        Map<UUID, Integer> toRemove = new LinkedHashMap<>();
        for (OrderItem oi : order.getItems()) {
            toRemove.merge(oi.getSizeVariant().getId(), oi.getQuantity(), Integer::sum);
        }

        Cart cart = cartRepository.findByUserId(owner.getId()).orElse(null);
        if (cart == null || cart.getItems().isEmpty() || toRemove.isEmpty()) {
            return;
        }

        for (Map.Entry<UUID, Integer> entry : toRemove.entrySet()) {
            UUID variantId = entry.getKey();
            int remaining = entry.getValue();
            Iterator<CartItem> it = cart.getItems().iterator();
            while (it.hasNext() && remaining > 0) {
                CartItem ci = it.next();
                if (!ci.getSizeVariant().getId().equals(variantId)) {
                    continue;
                }
                int q = ci.getQuantity();
                if (q <= remaining) {
                    remaining -= q;
                    it.remove();
                } else {
                    ci.setQuantity(q - remaining);
                    remaining = 0;
                }
            }
        }
        cartRepository.save(cart);
    }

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

    private void scheduleOrderConfirmationEmailAfterCommit(UUID orderId) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            try {
                emailNotificationService.sendOrderConfirmationEmail(orderId);
            } catch (Exception e) {
                log.warn("Order confirmation email scheduling failed: {}", e.getMessage());
            }
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        try {
                            emailNotificationService.sendOrderConfirmationEmail(orderId);
                        } catch (Exception e) {
                            log.warn("Order confirmation email scheduling failed: {}", e.getMessage());
                        }
                    }
                });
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
