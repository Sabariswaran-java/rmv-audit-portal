package com.ledgerline.portal.controller;

import com.ledgerline.portal.entity.TaxRate;
import com.ledgerline.portal.repository.TaxRateRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/rates")
public class RateController {
    private final TaxRateRepository repository;

    public RateController(TaxRateRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public RatesCatalog ratesCatalog() {
        return new RatesCatalog(
                gstRates(),
                tdsRates(),
                auditThresholds()
        );
    }

    @GetMapping("/tds")
    public List<TaxRate> tdsRates() {
        return repository.findAllByRateTypeAndActiveTrueOrderByCodeAsc("TDS");
    }

    @GetMapping("/tcs")
    public List<TaxRate> tcsRates() {
        return repository.findAllByRateTypeAndActiveTrueOrderByCodeAsc("TCS");
    }

    @GetMapping("/depreciation")
    public List<TaxRate> depreciationRates() {
        return repository.findAllByRateTypeAndActiveTrueOrderByCodeAsc("DEPRECIATION");
    }

    @GetMapping("/gst")
    public List<TaxRate> gstRates() {
        return repository.findAllByRateTypeAndActiveTrueOrderByCodeAsc("GST");
    }

    @GetMapping("/audit-thresholds")
    public List<TaxRate> auditThresholds() {
        return repository.findAllByRateTypeAndActiveTrueOrderByCodeAsc("THRESHOLD");
    }

    @GetMapping("/interest/delay")
    public List<TaxRate> delayInterestRates() {
        return repository.findAllByRateTypeAndActiveTrueOrderByCodeAsc("INTEREST_DELAY");
    }

    @GetMapping("/interest/refund")
    public List<TaxRate> refundInterestRates() {
        return repository.findAllByRateTypeAndActiveTrueOrderByCodeAsc("INTEREST_REFUND");
    }

    public record RatesCatalog(
            List<TaxRate> gst,
            List<TaxRate> tds,
            List<TaxRate> auditThresholds
    ) {
    }
}
