package com.ledgerline.portal.service;

import com.ledgerline.portal.dto.NavigationNodeResponse;
import com.ledgerline.portal.entity.NavigationNode;
import com.ledgerline.portal.repository.NavigationNodeRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class NavigationService {
    private final NavigationNodeRepository repository;

    public NavigationService(NavigationNodeRepository repository) {
        this.repository = repository;
    }

    @Cacheable("navigation-tree")
    public List<NavigationNodeResponse> tree() {
        List<NavigationNode> nodes = repository.findAllByActiveTrueOrderBySortOrderAsc();
        Map<Long, List<NavigationNode>> childrenByParent = new LinkedHashMap<>();
        nodes.forEach(node -> childrenByParent
                .computeIfAbsent(node.getParentId(), ignored -> new ArrayList<>())
                .add(node));
        return nodes.stream()
                .filter(node -> node.getParentId() == null)
                .map(node -> toResponse(node, childrenByParent))
                .toList();
    }

    private NavigationNodeResponse toResponse(
            NavigationNode node,
            Map<Long, List<NavigationNode>> childrenByParent) {
        List<NavigationNodeResponse> children = childrenByParent
                .getOrDefault(node.getId(), List.of())
                .stream()
                .map(child -> toResponse(child, childrenByParent))
                .toList();
        return new NavigationNodeResponse(node.getId(), node.getCategory(), node.getGroupName(),
                node.getLabel(), node.getSlug(), node.getRoute(), children);
    }
}
