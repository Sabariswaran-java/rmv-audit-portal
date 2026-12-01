package com.ledgerline.portal.repository;

import com.ledgerline.portal.entity.NavigationNode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NavigationNodeRepository extends JpaRepository<NavigationNode, Long> {
    List<NavigationNode> findAllByActiveTrueOrderBySortOrderAsc();
    Optional<NavigationNode> findByCategoryAndSlugAndActiveTrue(String category, String slug);
}
