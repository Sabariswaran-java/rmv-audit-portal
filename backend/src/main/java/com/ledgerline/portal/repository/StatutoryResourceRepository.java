package com.ledgerline.portal.repository;

import com.ledgerline.portal.entity.StatutoryResource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface StatutoryResourceRepository extends JpaRepository<StatutoryResource, String> {
    @Query("""
            select resource from StatutoryResource resource
            where resource.active = true and
              (:query = '' or lower(resource.actName) like lower(concat('%', :query, '%'))
                or lower(coalesce(resource.section, '')) like lower(concat('%', :query, '%'))
                or lower(resource.description) like lower(concat('%', :query, '%'))
                or lower(resource.id) like lower(concat('%', :query, '%')))
            order by resource.category, resource.actName
            """)
    List<StatutoryResource> searchActive(@Param("query") String query, Pageable pageable);
}
