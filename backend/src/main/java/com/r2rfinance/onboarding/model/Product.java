package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @Column(name = "product_code", length = 40)
    private String productCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "product_type", nullable = false, length = 20)
    private ProductType productType;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "risk_band", nullable = false, length = 20)
    private String riskBand;

    @Column(nullable = false)
    private boolean active;

    protected Product() {
    }

    public Product(String productCode, ProductType productType, String name, String riskBand, boolean active) {
        this.productCode = productCode;
        this.productType = productType;
        this.name = name;
        this.riskBand = riskBand;
        this.active = active;
    }

    public String getProductCode() { return productCode; }
    public ProductType getProductType() { return productType; }
    public String getName() { return name; }
    public String getRiskBand() { return riskBand; }
    public boolean isActive() { return active; }

    @Override
    public boolean equals(Object o) {
        return this == o || (o instanceof Product p && Objects.equals(productCode, p.productCode));
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(productCode);
    }
}
