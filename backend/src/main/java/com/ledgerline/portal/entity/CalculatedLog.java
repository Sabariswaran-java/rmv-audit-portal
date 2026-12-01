package com.ledgerline.portal.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "calculated_logs")
public class CalculatedLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 40, nullable = false)
    private String calculator;

    @Column(length = 80, nullable = false)
    private String resultLabel;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected CalculatedLog() {
    }

    public CalculatedLog(String calculator, String resultLabel) {
        this.calculator = calculator;
        this.resultLabel = resultLabel;
    }

    @PrePersist
    void setCreatedAt() {
        createdAt = Instant.now();
    }
}
