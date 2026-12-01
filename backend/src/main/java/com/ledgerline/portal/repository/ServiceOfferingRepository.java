package com.ledgerline.portal.repository;

import com.ledgerline.portal.entity.ServiceOffering;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ServiceOfferingRepository extends JpaRepository<ServiceOffering, Long> {
    List<ServiceOffering> findAllByActiveTrueOrderByIdAsc();
    boolean existsByTitleAndActiveTrue(String title);
}
