package com.vaultkicks.service;

import com.vaultkicks.model.entity.InventoryReservation;
import com.vaultkicks.model.entity.SizeVariant;
import com.vaultkicks.model.entity.User;
import com.vaultkicks.model.enums.ReservationStatus;
import com.vaultkicks.repository.InventoryReservationRepository;
import com.vaultkicks.repository.SizeVariantRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Inventory / {@code SizeVariant} operations aligned with DFD Level 2 <strong>P3.3</strong>
 * (atomic stock check &amp; place lock — FR-022, FR-024) and data store <strong>Dvar</strong>.
 * <p>
 * Thread-safety: (1) per-variant JVM monitors serialize concurrent updates for the same SKU size;
 * (2) JPA {@code PESSIMISTIC_WRITE} on the variant row within the checkout transaction (NFR-PER-003).
 */
@Service
public class StockService {

    private final SizeVariantRepository sizeVariantRepository;
    private final InventoryReservationRepository reservationRepository;

    /**
     * One intrinsic lock per size variant id — reduces oversell races during high-traffic drops.
     */
    private final Map<UUID, Object> variantMonitors = new ConcurrentHashMap<>();

    public StockService(SizeVariantRepository sizeVariantRepository,
                        InventoryReservationRepository reservationRepository) {
        this.sizeVariantRepository = sizeVariantRepository;
        this.reservationRepository = reservationRepository;
    }

    private Object monitorFor(UUID sizeVariantId) {
        return variantMonitors.computeIfAbsent(sizeVariantId, id -> new Object());
    }

    /**
     * DFD <strong>P3.3</strong> — read current availability vs active {@code ACTIVE} reservations (IC-01).
     *
     * @return {@code true} if physical stock covers requested qty including other active holds
     */
    public boolean hasAvailableStock(UUID sizeVariantId, int requestedQty) {
        synchronized (monitorFor(sizeVariantId)) {
            SizeVariant variant = sizeVariantRepository.findById(sizeVariantId)
                    .orElseThrow(() -> new IllegalArgumentException("Unknown SizeVariant: " + sizeVariantId));
            int activeReserved = activeReservedSum(sizeVariantId);
            return variant.isAvailable()
                    && variant.getStockOnHand() >= activeReserved + requestedQty;
        }
    }

    /**
     * DFD <strong>P3.3</strong> — pessimistic DB lock + reservation row; invoked inside checkout transaction.
     * DFD <strong>P3.4</strong> — caller sets {@code expiresAt} (FR-023 TTL).
     */
    public InventoryReservation reserveStock(UUID sizeVariantId, User user, int qty, Instant expiresAt) {
        if (qty <= 0) {
            throw new IllegalArgumentException("Quantity must be positive");
        }
        synchronized (monitorFor(sizeVariantId)) {
            SizeVariant locked = sizeVariantRepository.findByIdForUpdate(sizeVariantId)
                    .orElseThrow(() -> new IllegalArgumentException("Unknown SizeVariant: " + sizeVariantId));

            if (!locked.getProduct().isPurchasable()) {
                throw new IllegalStateException("Product not purchasable (FR-055 / BR-01)");
            }

            int activeReserved = activeReservedSum(sizeVariantId);

            if (locked.getStockOnHand() < activeReserved + qty) {
                throw new InsufficientStockException(
                        "Insufficient stock for variant " + sizeVariantId + " (FR-024 / IC-01)");
            }

            InventoryReservation r = new InventoryReservation();
            r.setSizeVariant(locked);
            r.setUser(user);
            r.setReservedQty(qty);
            r.setStatus(ReservationStatus.ACTIVE);
            r.setExpiresAt(expiresAt);
            return reservationRepository.save(r);
        }
    }

    /**
     * DFD <strong>P3.5</strong> — release hold (FR-025); used on payment failure / cancel / timeout paths.
     */
    public void releaseReservation(UUID reservationId, ReservationStatus terminalStatus) {
        InventoryReservation r = reservationRepository.findById(reservationId)
                .orElseThrow(() -> new IllegalArgumentException("Unknown reservation: " + reservationId));
        synchronized (monitorFor(r.getSizeVariant().getId())) {
            r.setStatus(terminalStatus);
            reservationRepository.save(r);
        }
    }

    private int activeReservedSum(UUID sizeVariantId) {
        Long sum = reservationRepository.sumReservedQtyByVariantAndStatus(
                sizeVariantId, ReservationStatus.ACTIVE);
        return sum == null ? 0 : sum.intValue();
    }
}
