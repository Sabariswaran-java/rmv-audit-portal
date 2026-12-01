package com.ledgerline.portal.service;

import com.ledgerline.portal.dto.InquiryRequest;
import com.ledgerline.portal.dto.InquiryResponse;
import com.ledgerline.portal.entity.AuditInquiry;
import com.ledgerline.portal.entity.AuditNotificationLog;
import com.ledgerline.portal.repository.AuditInquiryRepository;
import com.ledgerline.portal.repository.AuditNotificationLogRepository;
import com.ledgerline.portal.repository.ServiceOfferingRepository;
import org.springframework.http.HttpStatus;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class InquiryService {
    private static final Logger logger = LoggerFactory.getLogger(InquiryService.class);
    private final AuditInquiryRepository repository;
    private final AuditNotificationLogRepository notificationLogs;
    private final ServiceOfferingRepository serviceOfferings;
    private final InquiryEncryption encryption;

    public InquiryService(
            AuditInquiryRepository repository,
            AuditNotificationLogRepository notificationLogs,
            ServiceOfferingRepository serviceOfferings,
            InquiryEncryption encryption) {
        this.repository = repository;
        this.notificationLogs = notificationLogs;
        this.serviceOfferings = serviceOfferings;
        this.encryption = encryption;
    }

    @Transactional
    public InquiryResponse create(InquiryRequest request) {
        String service = request.service().trim();
        if (!serviceOfferings.existsByTitleAndActiveTrue(service)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select an active service offering.");
        }
        AuditInquiry saved = repository.save(new AuditInquiry(
                encryption.encrypt(request.name().trim()),
                encryption.encrypt(request.email().trim().toLowerCase()),
                request.organisation() == null || request.organisation().isBlank()
                        ? null : encryption.encrypt(request.organisation().trim()),
                service,
                encryption.encrypt(request.message().trim())
        ));
        notificationLogs.save(new AuditNotificationLog(saved.getId(), "INQUIRY_RECEIVED", service));
        logger.info("Audit inquiry recorded: id={}, service={}", saved.getId(), service);
        return new InquiryResponse(saved.getId(), "received", saved.getCreatedAt());
    }
}
