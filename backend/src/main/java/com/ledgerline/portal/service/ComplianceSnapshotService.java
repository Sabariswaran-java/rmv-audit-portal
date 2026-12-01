package com.ledgerline.portal.service;

import com.ledgerline.portal.entity.ComplianceMetric;
import com.ledgerline.portal.repository.ComplianceMetricRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class ComplianceSnapshotService {
    private final ComplianceMetricRepository repository;

    public ComplianceSnapshotService(ComplianceMetricRepository repository) {
        this.repository = repository;
    }

    public Snapshot snapshot() {
        return new Snapshot(repository.findAllByOrderByIdAsc(), Instant.now());
    }

    public record Snapshot(List<ComplianceMetric> metrics, Instant refreshedAt) {
    }
}
