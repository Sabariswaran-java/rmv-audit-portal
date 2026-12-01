package com.ledgerline.portal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CalculatedLogRequest(
        @NotBlank @Size(max = 40) String calculator,
        @NotBlank @Size(max = 80) String resultLabel
) {
}
