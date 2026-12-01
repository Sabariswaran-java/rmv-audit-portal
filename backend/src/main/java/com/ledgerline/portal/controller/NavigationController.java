package com.ledgerline.portal.controller;

import com.ledgerline.portal.dto.NavigationNodeResponse;
import com.ledgerline.portal.service.NavigationService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/navigation")
public class NavigationController {
    private final NavigationService service;

    public NavigationController(NavigationService service) {
        this.service = service;
    }

    @GetMapping("/tree")
    public List<NavigationNodeResponse> tree() {
        return service.tree();
    }
}
