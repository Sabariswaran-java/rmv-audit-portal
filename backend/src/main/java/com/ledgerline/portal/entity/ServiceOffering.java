package com.ledgerline.portal.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "service_offerings")
public class ServiceOffering {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 120, nullable = false)
    private String title;

    @Column(length = 80, nullable = false)
    private String category;

    @Column(length = 1200, nullable = false)
    private String description;

    @Column(length = 240, nullable = false)
    private String regulatoryRef;

    @Column(length = 40, nullable = false)
    private String iconName;

    @Column(nullable = false)
    private boolean active;

    protected ServiceOffering() {
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getCategory() { return category; }
    public String getDescription() { return description; }
    public String getRegulatoryRef() { return regulatoryRef; }
    public String getIconName() { return iconName; }
}
