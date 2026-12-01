package com.ledgerline.portal.service;

import com.ledgerline.portal.entity.ServiceOffering;
import com.ledgerline.portal.repository.ServiceOfferingRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ServiceOfferingService {
    private final ServiceOfferingRepository repository;

    public ServiceOfferingService(ServiceOfferingRepository repository) {
        this.repository = repository;
    }

    @Cacheable("service-offerings")
    public List<ServiceOffering> listActive() {
        return repository.findAllByActiveTrueOrderByIdAsc();
    }
}
