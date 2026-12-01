package com.ledgerline.portal.service;

import com.ledgerline.portal.dto.ResourceResponse;
import com.ledgerline.portal.entity.HsnCode;
import com.ledgerline.portal.entity.StatutoryResource;
import com.ledgerline.portal.entity.TaxRate;
import com.ledgerline.portal.repository.HsnCodeRepository;
import com.ledgerline.portal.repository.StatutoryResourceRepository;
import com.ledgerline.portal.repository.TaxRateRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class ResourceSearchService {
    private static final int MAX_RESULTS = 500;
    private final StatutoryResourceRepository resources;
    private final TaxRateRepository rates;
    private final HsnCodeRepository hsnCodes;

    public ResourceSearchService(
            StatutoryResourceRepository resources,
            TaxRateRepository rates,
            HsnCodeRepository hsnCodes) {
        this.resources = resources;
        this.rates = rates;
        this.hsnCodes = hsnCodes;
    }

    @Cacheable(value = "resource-search", key = "#query")
    public List<ResourceResponse> search(String query) {
        String normalized = query == null ? "" : query.trim().substring(0, Math.min(query.trim().length(), 120));
        PageRequest limit = PageRequest.of(0, MAX_RESULTS);
        List<ResourceResponse> results = new ArrayList<>();

        for (StatutoryResource resource : resources.searchActive(normalized, limit)) {
            results.add(new ResourceResponse(
                    resource.getId(), resource.getSection() == null || resource.getSection().isBlank()
                            ? resource.getActName() : resource.getSection(),
                    resource.getCategory(), resource.getDescription(), resource.getJurisdiction(),
                    resource.getSection(), resource.getEffectiveDate(), resource.getDownloadUrl()));
        }

        addRates(results, normalized, "TDS", "Direct tax", "%; effective ",
                " Verify current rates, thresholds, and applicability.");
        addRates(results, normalized, "TCS", "Direct tax", "%; effective ",
                " Verify current rates, thresholds, and applicability.");
        addRates(results, normalized, "DEPRECIATION", "Direct tax", "%; effective ",
                " Verify the applicable asset block and rules.");
        addRates(results, normalized, "GST", "GST", "%; effective ",
                " Verify the current classification and rate notification.");
        addRates(results, normalized, "INTEREST_DELAY", "Direct tax", "% per month; effective ",
                " Verify the applicable provision, period, and statutory calculation method.");
        addRates(results, normalized, "INTEREST_REFUND", "Direct tax", "% per month; effective ",
                " Verify the applicable provision, period, and statutory calculation method.");
        addRates(results, normalized, "THRESHOLD", "Direct tax", " INR; effective ",
                " Verify the applicable tax year, threshold, and statutory conditions.");

        for (HsnCode hsn : hsnCodes.searchActive(normalized, limit)) {
            String summary = hsn.getDescription()
                    + (hsn.getGstRate() == null ? "" : " Indicative GST rate: " + hsn.getGstRate()
                    + ". Verify the current classification and rate notification.");
            results.add(new ResourceResponse(hsn.getCode(), "HSN " + hsn.getCode(), "GST",
                    summary, "India", hsn.getCode(), null, null));
        }
        return results.stream().limit(MAX_RESULTS).toList();
    }

    private boolean contains(String query, String... values) {
        String normalized = query.toLowerCase();
        for (String value : values) {
            if (value != null && value.toLowerCase().contains(normalized)) {
                return true;
            }
        }
        return false;
    }

    private void addRates(
            List<ResourceResponse> results,
            String query,
            String rateType,
            String category,
            String unit,
            String qualification) {
        for (TaxRate rate : rates.findAllByRateTypeAndActiveTrueOrderByCodeAsc(rateType)) {
            if (query.isEmpty() || contains(query, rate.getCode(), rate.getDescription())) {
                results.add(new ResourceResponse(rate.getCode(), rate.getCode(), category,
                        rate.getDescription() + " (" + rate.getRate().stripTrailingZeros().toPlainString()
                                + unit + rate.getEffectiveFrom() + ")." + qualification,
                        "India", rate.getCode(), null, null));
            }
        }
    }
}
