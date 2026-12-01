package com.ledgerline.portal.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "hsn_codes")
public class HsnCode {
    @Id
    @Column(length = 20, nullable = false)
    private String code;

    @Column(length = 240, nullable = false)
    private String description;

    @Column(length = 40)
    private String gstRate;

    @Column(nullable = false)
    private boolean active;

    protected HsnCode() {
    }

    public String getCode() { return code; }
    public String getDescription() { return description; }
    public String getGstRate() { return gstRate; }
}
