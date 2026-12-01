package com.ledgerline.portal.controller;

import com.ledgerline.portal.dto.ResourceResponse;
import com.ledgerline.portal.dto.ResourceDetailResponse;
import com.ledgerline.portal.service.ResourceDetailService;
import com.ledgerline.portal.service.ResourceSearchService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/resources")
public class ResourceController {
    private final ResourceSearchService service;
    private final ResourceDetailService detailService;

    public ResourceController(ResourceSearchService service, ResourceDetailService detailService) {
        this.service = service;
        this.detailService = detailService;
    }

    @GetMapping
    public List<ResourceResponse> list(@RequestParam(defaultValue = "") String query) {
        return service.search(query);
    }

    @GetMapping("/search")
    public List<ResourceResponse> search(@RequestParam(defaultValue = "") String query) {
        return service.search(query);
    }

    @GetMapping("/detail")
    public ResourceDetailResponse detail(
            @RequestParam String category,
            @RequestParam String slug) {
        return detailService.get(category, slug);
    }
}
