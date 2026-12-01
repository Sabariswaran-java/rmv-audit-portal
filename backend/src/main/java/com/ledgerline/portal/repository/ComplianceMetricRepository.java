package com.ledgerline.portal.repository;

import com.ledgerline.portal.entity.ComplianceMetric;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplianceMetricRepository extends JpaRepository<ComplianceMetric, Long> {
    List<ComplianceMetric> findAllByOrderByIdAsc();
}
