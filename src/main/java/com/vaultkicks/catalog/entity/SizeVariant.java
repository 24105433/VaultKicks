package com.vaultkicks.catalog.entity;

import com.vaultkicks.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.Hibernate;

import java.math.BigDecimal;
import java.util.Objects;

@Entity
@Table(name = "size_variants")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SizeVariant extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "colorway_id", nullable = false)
    private Colorway colorway;

    @Column(name = "size_label", nullable = false, length = 20)
    private String sizeLabel;

    @Column(name = "stock_on_hand", nullable = false)
    @Builder.Default
    private int stockOnHand = 0;

    @Column(name = "committed_qty", nullable = false)
    @Builder.Default
    private int committedQty = 0;

    @Column(name = "price_override", precision = 10, scale = 2)
    private BigDecimal priceOverride;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    /**
     * Available units (excluding any active reservations — those are handled in checkout module).
     */
    public int availableStock() {
        return stockOnHand - committedQty;
    }

    /**
     * Whether at least `qty` units could be reserved right now from the on-hand pool.
     * Note: this does NOT account for active reservations — that's the checkout service's job.
     */
    public boolean hasOnHandFor(int qty) {
        return availableStock() >= qty;
    }

    /**
     * Effective price: override if set, otherwise the colorway's base price.
     */
    public BigDecimal effectivePrice() {
        return priceOverride != null ? priceOverride : colorway.getBasePrice();
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (o == null || Hibernate.getClass(this) != Hibernate.getClass(o)) {
            return false;
        }
        SizeVariant that = (SizeVariant) o;
        return getId() != null && Objects.equals(getId(), that.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(getId());
    }
}
