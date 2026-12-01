package com.ledgerline.portal.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "compliance_metrics")
public class ComplianceMetric {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 120, nullable = false)
    private String metricTitle;

    @Column(nullable = false)
    private int completionPercentage;

    @Column(length = 40, nullable = false)
    private String status;

    @Column(nullable = false)
    private Instant updatedTimestamp;

    protected ComplianceMetric() {
    }

    @PreUpdate
    void updateTimestamp() {
        updatedTimestamp = Instant.now();
    }

    public Long getId() { return id; }
    public String getMetricTitle() { return metricTitle; }
    public int getCompletionPercentage() { return completionPercentage; }
    public String getStatus() { return status; }
    public Instant getUpdatedTimestamp() { return updatedTimestamp; }
}
