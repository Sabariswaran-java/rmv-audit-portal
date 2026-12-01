package com.ledgerline.portal.dto;

import java.time.LocalDate;
import java.util.List;

public record ResourceDetailResponse(
        String code,
        String title,
        String category,
        String summary,
        String jurisdiction,
        String section,
        LocalDate effectiveDate,
        String downloadUrl,
        String route,
        List<ResourceResponse> relatedResources
) {
}
