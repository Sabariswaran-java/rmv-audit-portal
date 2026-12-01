package com.ledgerline.portal.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDate;

@Entity
@Table(name = "statutory_resources")
public class StatutoryResource {
    @Id
    @Column(length = 100, nullable = false)
    private String id;

    @Column(length = 40, nullable = false)
    private String category;

    @Column(length = 240, nullable = false)
    private String actName;

    @Column(length = 100)
    private String section;

    @Column(length = 80, nullable = false)
    private String jurisdiction;

    @Column(length = 1000, nullable = false)
    private String description;

    private LocalDate effectiveDate;

    @Column(length = 1000)
    private String downloadUrl;

    @Column(nullable = false)
    private boolean active;

    protected StatutoryResource() {
    }

    public String getId() { return id; }
    public String getCategory() { return category; }
    public String getActName() { return actName; }
    public String getSection() { return section; }
    public String getJurisdiction() { return jurisdiction; }
    public String getDescription() { return description; }
    public LocalDate getEffectiveDate() { return effectiveDate; }
    public String getDownloadUrl() { return downloadUrl; }
}
