package com.ledgerline.portal.repository;

import com.ledgerline.portal.entity.TaxRate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TaxRateRepository extends JpaRepository<TaxRate, String> {
    List<TaxRate> findAllByRateTypeAndActiveTrueOrderByCodeAsc(String rateType);
}
