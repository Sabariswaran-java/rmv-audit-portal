package com.ledgerline.portal.dto;

import java.util.List;

public record NavigationNodeResponse(
        Long id,
        String category,
        String groupName,
        String label,
        String slug,
        String route,
        List<NavigationNodeResponse> children
) {
}
