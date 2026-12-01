package com.ledgerline.portal.dto;

import java.time.LocalDate;

public record ResourceResponse(
        String code,
        String title,
        String category,
        String summary,
        String jurisdiction,
        String section,
        LocalDate effectiveDate,
        String downloadUrl
) {
}
