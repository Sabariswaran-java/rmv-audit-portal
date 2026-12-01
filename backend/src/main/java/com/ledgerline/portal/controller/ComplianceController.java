package com.ledgerline.portal.controller;

import com.ledgerline.portal.service.ComplianceSnapshotService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/compliance")
public class ComplianceController {
    private final ComplianceSnapshotService service;

    public ComplianceController(ComplianceSnapshotService service) {
        this.service = service;
    }

    @GetMapping("/snapshot")
    public ComplianceSnapshotService.Snapshot snapshot() {
        return service.snapshot();
    }
}
