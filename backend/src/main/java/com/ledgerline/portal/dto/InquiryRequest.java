package com.ledgerline.portal.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record InquiryRequest(
        @NotBlank @Size(max = 120) String name,
        @NotBlank @Email @Size(max = 254) String email,
        @Size(max = 160) String organisation,
        @NotBlank @Size(max = 100) String service,
        @NotBlank @Size(min = 10, max = 2000) String message
) {
}
