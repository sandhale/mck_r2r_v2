package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.dto.application.ApplicationCreateRequest;
import com.r2rfinance.onboarding.dto.application.ApplicationResponse;
import com.r2rfinance.onboarding.dto.application.CreatedApplication;
import com.r2rfinance.onboarding.dto.application.IdentityStatusResponse;
import com.r2rfinance.onboarding.exception.ForbiddenException;
import com.r2rfinance.onboarding.exception.NotFoundException;
import com.r2rfinance.onboarding.mapper.ApplicationMapper;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.model.AuditSeverity;
import com.r2rfinance.onboarding.repository.ApplicationRepository;
import com.r2rfinance.onboarding.model.IdentityDocument;
import com.r2rfinance.onboarding.model.IdentityVerification;
import com.r2rfinance.onboarding.model.VerificationResult;
import com.r2rfinance.onboarding.repository.EligibilityAssessmentRepository;
import com.r2rfinance.onboarding.repository.IdentityDocumentRepository;
import com.r2rfinance.onboarding.repository.IdentityVerificationRepository;
import com.r2rfinance.onboarding.repository.ProductRepository;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ApplicationService {

    private final ApplicationRepository applications;
    private final ProductRepository products;
    private final EligibilityAssessmentRepository assessments;
    private final IdentityVerificationRepository verifications;
    private final IdentityDocumentRepository documents;
    private final ApplicationMapper mapper;
    private final ApplicationEventService events;
    private final AuditService audit;
    private final Clock clock;

    public ApplicationService(ApplicationRepository applications, ProductRepository products,
                              EligibilityAssessmentRepository assessments,
                              IdentityVerificationRepository verifications, IdentityDocumentRepository documents,
                              ApplicationMapper mapper,
                              ApplicationEventService events, AuditService audit, Clock clock) {
        this.applications = applications;
        this.products = products;
        this.assessments = assessments;
        this.verifications = verifications;
        this.documents = documents;
        this.mapper = mapper;
        this.events = events;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional
    public CreatedApplication create(CurrentUser user, ApplicationCreateRequest request, String idempotencyKey) {
        Optional<Application> existing = applications.findByApplicantIdAndIdempotencyKey(user.id(), idempotencyKey);
        if (existing.isPresent()) {
            return new CreatedApplication(toResponse(existing.get()), true);
        }
        products.findByProductCodeAndActiveTrue(request.productCode())
                .orElseThrow(() -> new NotFoundException("PRODUCT_NOT_FOUND", "Unknown product."));
        Application app = applications.saveAndFlush(Application.start(UUID.randomUUID(), request.productCode(),
                user.id(), idempotencyKey, clock.instant().truncatedTo(ChronoUnit.MILLIS)));
        events.record(ApplicationEventType.ApplicationStarted, app.getId(), user.id().toString(),
                Map.of("productCode", app.getProductCode()));
        audit.record(user.id().toString(), "APPLICATION_CREATED", "Application", app.getId().toString(), app.getId(),
                AuditSeverity.INFO, Map.of("productCode", app.getProductCode()));
        return new CreatedApplication(toResponse(app), false);
    }

    @Transactional(readOnly = true)
    public ApplicationResponse get(CurrentUser user, UUID applicationId) {
        return toResponse(requireOwned(user.id(), applicationId));
    }

    /** Loads an owned application: 404 when unknown, 403 when it belongs to someone else. */
    @Transactional(readOnly = true)
    public Application requireOwned(UUID applicantId, UUID applicationId) {
        return applications.findOwned(applicationId, applicantId).orElseThrow(() ->
                applications.existsById(applicationId)
                        ? new ForbiddenException("You do not have access to this application.")
                        : new NotFoundException("APPLICATION_NOT_FOUND", "Application not found."));
    }

    ApplicationResponse toResponse(Application app) {
        return mapper.toResponse(app,
                assessments.findFirstByApplicationIdOrderByAssessedAtDesc(app.getId()).orElse(null))
                .withIdentity(identityStatus(app));
    }

    /** Null until a verification exists, so a reload can tell a pending check from a failed one with fallback. */
    private IdentityStatusResponse identityStatus(Application app) {
        IdentityVerification v = verifications.findFirstByApplicationIdOrderByCreatedAtDesc(app.getId()).orElse(null);
        if (v == null) {
            return null;
        }
        IdentityDocument doc = documents.findByApplicationId(app.getId()).stream()
                .max(java.util.Comparator.comparing(IdentityDocument::getCreatedAt)).orElse(null);
        boolean fallback = v.getResult() == VerificationResult.FAILED && doc == null;
        return new IdentityStatusResponse(v.getResult().name(), v.getVerifiedAt(), fallback,
                doc == null ? null : new IdentityStatusResponse.DocumentSummary(doc.getDocumentType().name(), doc.getExpiryDate()));
    }
}
