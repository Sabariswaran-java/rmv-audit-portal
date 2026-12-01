package com.ledgerline.portal.dto;

import java.time.Instant;

public record InquiryResponse(Long id, String status, Instant createdAt) {
}
