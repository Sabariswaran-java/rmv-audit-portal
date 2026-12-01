package com.ledgerline.portal.controller;

import com.ledgerline.portal.entity.ServiceOffering;
import com.ledgerline.portal.service.ServiceOfferingService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/services")
public class ServiceOfferingController {
    private final ServiceOfferingService service;

    public ServiceOfferingController(ServiceOfferingService service) {
        this.service = service;
    }

    @GetMapping
    public List<ServiceOffering> list() {
        return service.listActive();
    }
}
