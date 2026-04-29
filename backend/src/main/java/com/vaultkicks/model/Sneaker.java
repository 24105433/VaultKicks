package com.vaultkicks.model;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * API / report POJO for a sneaker listing (maps from {@link com.vaultkicks.model.entity.Product} + variant).
 * US-008–US-012; DFD 2.0 Browse &amp; Filter.
 */
public class Sneaker {

    private UUID productId;
    private String sku;
    private String brand;
    private String model;
    private String colorway;
    private BigDecimal displayPrice;
    private boolean inStock;

    public Sneaker() {
    }

    public Sneaker(UUID productId, String sku, String brand, String model, String colorway,
                   BigDecimal displayPrice, boolean inStock) {
        this.productId = productId;
        this.sku = sku;
        this.brand = brand;
        this.model = model;
        this.colorway = colorway;
        this.displayPrice = displayPrice;
        this.inStock = inStock;
    }

    public UUID getProductId() {
        return productId;
    }

    public void setProductId(UUID productId) {
        this.productId = productId;
    }

    public String getSku() {
        return sku;
    }

    public void setSku(String sku) {
        this.sku = sku;
    }

    public String getBrand() {
        return brand;
    }

    public void setBrand(String brand) {
        this.brand = brand;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }

    public String getColorway() {
        return colorway;
    }

    public void setColorway(String colorway) {
        this.colorway = colorway;
    }

    public BigDecimal getDisplayPrice() {
        return displayPrice;
    }

    public void setDisplayPrice(BigDecimal displayPrice) {
        this.displayPrice = displayPrice;
    }

    public boolean isInStock() {
        return inStock;
    }

    public void setInStock(boolean inStock) {
        this.inStock = inStock;
    }
}
