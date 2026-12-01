package com.ledgerline.portal.controller;

import com.ledgerline.portal.dto.CalculatedLogRequest;
import com.ledgerline.portal.entity.CalculatedLog;
import com.ledgerline.portal.repository.CalculatedLogRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/calculations/logs")
public class CalculationLogController {
    private final CalculatedLogRepository repository;

    public CalculationLogController(CalculatedLogRepository repository) {
        this.repository = repository;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public void create(@Valid @RequestBody CalculatedLogRequest request) {
        repository.save(new CalculatedLog(request.calculator().trim(), request.resultLabel().trim()));
    }
}
