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
@Table(name = "audit_notification_logs")
public class AuditNotificationLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "inquiry_id", nullable = false)
    private Long inquiryId;

    @Column(length = 40, nullable = false)
    private String eventType;

    @Column(length = 100, nullable = false)
    private String service;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected AuditNotificationLog() {
    }

    public AuditNotificationLog(Long inquiryId, String eventType, String service) {
        this.inquiryId = inquiryId;
        this.eventType = eventType;
        this.service = service;
    }

    @PrePersist
    void setCreatedAt() {
        createdAt = Instant.now();
    }
}
