package com.ledgerline.portal.service;

import com.ledgerline.portal.dto.ResourceDetailResponse;
import com.ledgerline.portal.dto.ResourceResponse;
import com.ledgerline.portal.entity.NavigationNode;
import com.ledgerline.portal.repository.NavigationNodeRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ResourceDetailService {
    private final NavigationNodeRepository navigation;
    private final ResourceSearchService resources;

    public ResourceDetailService(NavigationNodeRepository navigation, ResourceSearchService resources) {
        this.navigation = navigation;
        this.resources = resources;
    }

    @Cacheable(value = "resource-details", key = "#category + ':' + #slug")
    public ResourceDetailResponse get(String category, String slug) {
        String normalizedCategory = category.trim().replace('-', '_').toUpperCase();
        NavigationNode node = navigation.findByCategoryAndSlugAndActiveTrue(normalizedCategory, slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Resource not found."));
        String lookupTerm = node.getLabel().replaceFirst("(?i)^rates?\\s+(of|for)\\s+", "").trim();
        if (lookupTerm.isBlank()) {
            lookupTerm = node.getLabel();
        }
        List<ResourceResponse> matches = resources.search(lookupTerm);
        if (matches.isEmpty()) {
            String firstTerm = lookupTerm.split("\\s+", 2)[0];
            if (!firstTerm.equalsIgnoreCase(lookupTerm)) {
                matches = resources.search(firstTerm);
            }
        }
        String normalizedLabel = normalize(lookupTerm);
        ResourceResponse exact = matches.stream()
                .filter(resource -> resource.title().equalsIgnoreCase(node.getLabel())
                        || resource.code().equalsIgnoreCase(node.getSlug())
                        || normalize(resource.title()).startsWith(normalizedLabel)
                        || normalize(resource.code()).startsWith(normalizedLabel))
                .findFirst()
                .orElse(null);
        List<ResourceResponse> related = matches.stream()
                .filter(resource -> exact == null || !resource.code().equals(exact.code()))
                .limit(8)
                .toList();
        String title = exact == null ? node.getLabel() : exact.title();
        String summary = exact == null
                ? "This entry is part of the database-managed " + node.getCategory()
                    + " reference index. Refer to the applicable official legislation, notifications, and current rules before acting."
                : exact.summary();
        return new ResourceDetailResponse(
                exact == null ? node.getSlug() : exact.code(),
                title,
                exact == null ? node.getCategory() : exact.category(),
                summary,
                exact == null ? "India" : exact.jurisdiction(),
                exact == null ? null : exact.section(),
                exact == null ? null : exact.effectiveDate(),
                exact == null ? null : exact.downloadUrl(),
                node.getRoute(),
                related
        );
    }

    private String normalize(String value) {
        return value.replaceAll("[^a-zA-Z0-9]", "").toLowerCase();
    }
}
