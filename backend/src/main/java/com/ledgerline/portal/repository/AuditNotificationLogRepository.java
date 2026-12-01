package com.ledgerline.portal.repository;

import com.ledgerline.portal.entity.AuditNotificationLog;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditNotificationLogRepository extends JpaRepository<AuditNotificationLog, Long> {
}
