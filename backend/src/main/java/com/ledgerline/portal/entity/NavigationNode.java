package com.ledgerline.portal.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "navigation_nodes")
public class NavigationNode {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "parent_id")
    private Long parentId;

    @Column(length = 40, nullable = false)
    private String category;

    @Column(length = 40, nullable = false)
    private String groupName;

    @Column(length = 180, nullable = false)
    private String label;

    @Column(length = 200, nullable = false)
    private String slug;

    @Column(length = 1000, nullable = false)
    private String route;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean active;

    protected NavigationNode() {
    }

    public Long getId() { return id; }
    public Long getParentId() { return parentId; }
    public String getCategory() { return category; }
    public String getGroupName() { return groupName; }
    public String getLabel() { return label; }
    public String getSlug() { return slug; }
    public String getRoute() { return route; }
    public int getSortOrder() { return sortOrder; }
}
