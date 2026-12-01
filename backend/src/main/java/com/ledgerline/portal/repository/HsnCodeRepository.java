package com.ledgerline.portal.repository;

import com.ledgerline.portal.entity.HsnCode;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface HsnCodeRepository extends JpaRepository<HsnCode, String> {
    @Query("""
            select hsn from HsnCode hsn
            where hsn.active = true and
              (:query = '' or lower(hsn.code) like lower(concat('%', :query, '%'))
                or lower(hsn.description) like lower(concat('%', :query, '%'))
                or lower(coalesce(hsn.gstRate, '')) like lower(concat('%', :query, '%')))
            order by hsn.code
            """)
    List<HsnCode> searchActive(@Param("query") String query, Pageable pageable);
}
