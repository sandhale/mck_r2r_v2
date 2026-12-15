package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.dto.identity.IdentityDocumentCreate;
import com.r2rfinance.onboarding.dto.identity.IdentityDocumentResponse;
import com.r2rfinance.onboarding.exception.BadRequestException;
import com.r2rfinance.onboarding.exception.ConflictException;
import com.r2rfinance.onboarding.mapper.IdentityMapper;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.AuditSeverity;
import com.r2rfinance.onboarding.model.DocumentType;
import com.r2rfinance.onboarding.model.IdentityDocument;
import com.r2rfinance.onboarding.model.LifecycleState;
import com.r2rfinance.onboarding.model.PolicyKey;
import com.r2rfinance.onboarding.model.VerificationResult;
import com.r2rfinance.onboarding.repository.IdentityDocumentRepository;
import com.r2rfinance.onboarding.repository.IdentityVerificationRepository;
import com.r2rfinance.onboarding.repository.PolicyKeyRepository;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Records fallback document metadata after a failed digital check. Evidence only: it never changes state. */
@Service
public class IdentityDocumentService {

    public static final String DOCUMENT_TYPES_KEY = "identity.document.types";
    static final String DEFAULT_TYPES = "PASSPORT,DRIVING_LICENCE";

    private final ApplicationService applications;
    private final IdentityVerificationRepository verifications;
    private final IdentityDocumentRepository documents;
    private final PolicyKeyRepository policies;
    private final AuditService audit;
    private final IdentityMapper mapper;
    private final Clock clock;

    public IdentityDocumentService(ApplicationService applications, IdentityVerificationRepository verifications,
                                   IdentityDocumentRepository documents, PolicyKeyRepository policies,
                                   AuditService audit, IdentityMapper mapper, Clock clock) {
        this.applications = applications;
        this.verifications = verifications;
        this.documents = documents;
        this.policies = policies;
        this.audit = audit;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Transactional
    public IdentityDocumentResponse record(CurrentUser user, UUID applicationId, IdentityDocumentCreate request) {
        Application app = applications.requireOwned(user.id(), applicationId);
        DocumentType type = allowedType(request.documentType());
        var now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        if (!request.expiryDate().isAfter(LocalDate.now(clock.withZone(ZoneOffset.UTC)))) {
            throw new BadRequestException("DOCUMENT_EXPIRED", "The document must not have expired.");
        }
        boolean failed = verifications.findFirstByApplicationIdOrderByCreatedAtDesc(applicationId)
                .map(v -> v.getResult() == VerificationResult.FAILED).orElse(false);
        if (app.getLifecycleState() != LifecycleState.IDENTITY_PENDING || !failed) {
            throw new ConflictException("FALLBACK_NOT_AVAILABLE",
                    "Document fallback is available only after a failed digital identity check.");
        }
        IdentityDocument saved = documents.save(new IdentityDocument(UUID.randomUUID(), applicationId, type,
                request.expiryDate(), request.reference(), now, IdentityRecorder.RETENTION_DAYS));
        audit.record(user.id().toString(), "IDENTITY_DOCUMENT_RECORDED", "IdentityDocument", saved.getId().toString(),
                applicationId, AuditSeverity.INFO, Map.of("documentType", type.name()));
        return mapper.toResponse(saved);
    }

    private DocumentType allowedType(String value) {
        Set<String> allowed = Arrays.stream(policies.findById(DOCUMENT_TYPES_KEY).map(PolicyKey::getValue)
                        .orElse(DEFAULT_TYPES).split(","))
                .map(String::trim).collect(Collectors.toSet());
        if (value == null || !allowed.contains(value)) {
            throw new BadRequestException("INVALID_DOCUMENT_TYPE", "Only a passport or driving licence is accepted.");
        }
        try {
            return DocumentType.valueOf(value);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("INVALID_DOCUMENT_TYPE", "Only a passport or driving licence is accepted.");
        }
    }
}
