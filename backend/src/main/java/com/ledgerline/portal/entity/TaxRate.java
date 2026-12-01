package com.ledgerline.portal.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;

@Entity
@Table(name = "tax_rates")
public class TaxRate {
    @Id
    @Column(length = 100, nullable = false)
    private String code;

    @Column(length = 30, nullable = false)
    private String rateType;

    @Column(length = 200, nullable = false)
    private String description;

    @Column(nullable = false, precision = 18, scale = 4)
    private BigDecimal rate;

    @Column(length = 40, nullable = false)
    private String effectiveFrom;

    @Column(nullable = false)
    private boolean active;

    protected TaxRate() {
    }

    public String getCode() {
        return code;
    }

    public String getRateType() {
        return rateType;
    }

    public String getDescription() {
        return description;
    }

    public BigDecimal getRate() {
        return rate;
    }

    public String getEffectiveFrom() {
        return effectiveFrom;
    }
}
