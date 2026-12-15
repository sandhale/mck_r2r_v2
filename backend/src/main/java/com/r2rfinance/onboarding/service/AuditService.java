package com.r2rfinance.onboarding.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.r2rfinance.onboarding.model.AuditLog;
import com.r2rfinance.onboarding.model.AuditSeverity;
import com.r2rfinance.onboarding.repository.AuditLogRepository;
import com.r2rfinance.onboarding.web.Problems;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import org.slf4j.MDC;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Writes audit_logs. Joins the caller's transaction (so audit and business change commit together) and starts one
 * only when none is open. Metadata is PII-masked before it is stored.
 */
@Service
public class AuditService {

    public static final int DEFAULT_RETENTION_DAYS = 2555;

    private final AuditLogRepository repository;
    private final ObjectMapper mapper;
    private final Clock clock;

    public AuditService(AuditLogRepository repository, ObjectMapper mapper, Clock clock) {
        this.repository = repository;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public void record(String actor, String action, String entityType, String entityId, UUID applicationId,
                       AuditSeverity severity, Map<String, ?> metadata) {
        String json = null;
        if (metadata != null && !metadata.isEmpty()) {
            try {
                json = mapper.writeValueAsString(PiiMasker.sanitize(metadata));
            } catch (JsonProcessingException e) {
                json = "{\"error\":\"metadata not serialisable\"}";
            }
        }
        repository.save(new AuditLog(applicationId, actor, action, entityType, entityId,
                MDC.get(Problems.CORRELATION_MDC_KEY), severity, json,
                clock.instant().truncatedTo(ChronoUnit.MILLIS), DEFAULT_RETENTION_DAYS));
    }
}
