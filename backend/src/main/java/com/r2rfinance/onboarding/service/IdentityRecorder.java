package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.dto.identity.IdentityVerificationResponse;
import com.r2rfinance.onboarding.mapper.IdentityMapper;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.model.AuditSeverity;
import com.r2rfinance.onboarding.model.IdentityVerification;
import com.r2rfinance.onboarding.model.VerificationResult;
import com.r2rfinance.onboarding.repository.ApplicationRepository;
import com.r2rfinance.onboarding.repository.IdentityDocumentRepository;
import com.r2rfinance.onboarding.repository.IdentityVerificationRepository;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The two short transactions of a digital identity check. {@link IdentityService} calls them one after the other,
 * with the provider call between them, so the PENDING state is committed before the provider is contacted.
 */
@Service
public class IdentityRecorder {

    public static final int RETENTION_DAYS = 2555;

    /** The committed first step: which verification row the provider outcome belongs to. */
    public record Attempt(UUID verificationId, UUID applicationId) { }

    private final ApplicationService applications;
    private final ApplicationRepository applicationRepository;
    private final IdentityVerificationRepository verifications;
    private final IdentityDocumentRepository documents;
    private final ApplicationEventService events;
    private final AuditService audit;
    private final IdentityMapper mapper;
    private final Clock clock;

    public IdentityRecorder(ApplicationService applications, ApplicationRepository applicationRepository,
                            IdentityVerificationRepository verifications, IdentityDocumentRepository documents,
                            ApplicationEventService events, AuditService audit, IdentityMapper mapper, Clock clock) {
        this.applications = applications;
        this.applicationRepository = applicationRepository;
        this.verifications = verifications;
        this.documents = documents;
        this.events = events;
        this.audit = audit;
        this.mapper = mapper;
        this.clock = clock;
    }

    /** Transaction 1: owned application to IDENTITY_PENDING with a PENDING verification row. */
    @Transactional
    public Attempt begin(CurrentUser user, UUID applicationId, String digitalReference) {
        Application app = applications.requireOwned(user.id(), applicationId);
        var now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        app.beginIdentity(now);
        applicationRepository.saveAndFlush(app);
        IdentityVerification v = verifications.save(IdentityVerification.pending(UUID.randomUUID(), applicationId,
                digitalReference, now, RETENTION_DAYS));
        audit.record(user.id().toString(), "IDENTITY_VERIFICATION_REQUESTED", "IdentityVerification",
                v.getId().toString(), applicationId, AuditSeverity.INFO, Map.of("lifecycleState", "IDENTITY_PENDING"));
        return new Attempt(v.getId(), applicationId);
    }

    /** Transaction 2: records the normalised outcome, the event and, when passed, the move to SCREENING. */
    @Transactional
    public IdentityVerificationResponse complete(CurrentUser user, Attempt attempt, VerificationResult outcome) {
        Application app = applications.requireOwned(user.id(), attempt.applicationId());
        IdentityVerification v = verifications.findById(attempt.verificationId()).orElseThrow();
        var now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        v.record(outcome, now);
        verifications.save(v);
        if (outcome == VerificationResult.PASSED) {
            app.passIdentity(now);
            applicationRepository.saveAndFlush(app);
            events.record(ApplicationEventType.IdentityVerified, app.getId(), user.id().toString(),
                    Map.of("verificationId", v.getId().toString()));
        } else if (outcome == VerificationResult.FAILED) {
            events.record(ApplicationEventType.IdentityFailed, app.getId(), user.id().toString(),
                    Map.of("verificationId", v.getId().toString(), "fallbackAvailable", true));
        }
        audit.record(user.id().toString(), "IDENTITY_VERIFICATION_RECORDED", "IdentityVerification",
                v.getId().toString(), app.getId(), AuditSeverity.INFO,
                Map.of("result", outcome.name(), "lifecycleState", app.getLifecycleState().name()));
        boolean fallback = outcome == VerificationResult.FAILED && !documents.existsByApplicationId(app.getId());
        return mapper.toResponse(v, fallback);
    }

    /** The provider failed after the PENDING state was committed: keep that state and leave an audit trace. */
    @Transactional
    public void providerFailed(CurrentUser user, Attempt attempt) {
        audit.record(user.id().toString(), "IDENTITY_PROVIDER_FAILED", "IdentityVerification",
                attempt.verificationId().toString(), attempt.applicationId(), AuditSeverity.WARN, Map.of());
    }
}
