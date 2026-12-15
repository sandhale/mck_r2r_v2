package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.dto.screening.RiskAssessmentResponse;
import com.r2rfinance.onboarding.exception.ConflictException;
import com.r2rfinance.onboarding.mapper.ScreeningMapper;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.model.AuditSeverity;
import com.r2rfinance.onboarding.model.Declaration;
import com.r2rfinance.onboarding.model.LifecycleState;
import com.r2rfinance.onboarding.model.MatchOutcome;
import com.r2rfinance.onboarding.model.PolicyKey;
import com.r2rfinance.onboarding.model.Product;
import com.r2rfinance.onboarding.model.RiskAssessment;
import com.r2rfinance.onboarding.model.ScreeningResult;
import com.r2rfinance.onboarding.model.ScreeningType;
import com.r2rfinance.onboarding.model.VerificationResult;
import com.r2rfinance.onboarding.repository.DeclarationRepository;
import com.r2rfinance.onboarding.repository.IdentityVerificationRepository;
import com.r2rfinance.onboarding.repository.PolicyKeyRepository;
import com.r2rfinance.onboarding.repository.ProductRepository;
import com.r2rfinance.onboarding.repository.RiskAssessmentRepository;
import com.r2rfinance.onboarding.repository.ScreeningResultRepository;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The transactional steps of a screening run: the precondition check and the single write transaction. */
@Service
public class ScreeningRecorder {

    public static final String POLICY_VERSION_KEY = "risk.rating.policy.version";
    static final String DEFAULT_POLICY_VERSION = "risk-1";

    private final ApplicationService applications;
    private final IdentityVerificationRepository verifications;
    private final ScreeningResultRepository results;
    private final RiskAssessmentRepository risks;
    private final DeclarationRepository declarations;
    private final ProductRepository products;
    private final PolicyKeyRepository policies;
    private final RiskAssessmentService riskService;
    private final ApplicationEventService events;
    private final AuditService audit;
    private final ScreeningMapper mapper;
    private final Clock clock;

    public ScreeningRecorder(ApplicationService applications, IdentityVerificationRepository verifications,
                             ScreeningResultRepository results, RiskAssessmentRepository risks,
                             DeclarationRepository declarations, ProductRepository products,
                             PolicyKeyRepository policies, RiskAssessmentService riskService,
                             ApplicationEventService events, AuditService audit, ScreeningMapper mapper, Clock clock) {
        this.applications = applications;
        this.verifications = verifications;
        this.results = results;
        this.risks = risks;
        this.declarations = declarations;
        this.products = products;
        this.policies = policies;
        this.riskService = riskService;
        this.events = events;
        this.audit = audit;
        this.mapper = mapper;
        this.clock = clock;
    }

    /** Fails with 409 unless the owned application is in SCREENING with a PASSED identity and no earlier run. */
    @Transactional(readOnly = true)
    public void requireScreenable(CurrentUser user, UUID applicationId) {
        check(applications.requireOwned(user.id(), applicationId));
    }

    private void check(Application app) {
        if (app.getLifecycleState() != LifecycleState.SCREENING) {
            throw new ConflictException("INVALID_STATE", "Screening needs a passed identity check first.");
        }
        boolean passed = verifications.findFirstByApplicationIdOrderByCreatedAtDesc(app.getId())
                .map(v -> v.getResult() == VerificationResult.PASSED).orElse(false);
        if (!passed) {
            throw new ConflictException("IDENTITY_NOT_PASSED", "Screening needs a passed identity check first.");
        }
        if (results.existsByApplicationId(app.getId())) {
            throw new ConflictException("SCREENING_ALREADY_RUN", "Screening has already been run.");
        }
    }

    /** Persists 3 results, the risk assessment, the ScreeningCompleted event and the audit row in ONE transaction. */
    @Transactional
    public RiskAssessmentResponse persist(CurrentUser user, UUID applicationId, String runReference,
                                          Map<ScreeningType, MatchOutcome> outcomes) {
        Application app = applications.requireOwned(user.id(), applicationId);
        check(app);
        var now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        int retention = IdentityRecorder.RETENTION_DAYS;
        Map<String, String> declared = new HashMap<>();
        for (Declaration d : declarations.findByApplicationId(applicationId)) {
            declared.put(d.getDeclarationType(), d.getDeclaredValue());
        }
        String band = products.findById(app.getProductCode()).map(Product::getRiskBand).orElse(null);
        RiskAssessmentService.Assessment a = riskService.assess(outcomes, declared, band);
        String version = policies.findById(POLICY_VERSION_KEY).map(PolicyKey::getValue).orElse(DEFAULT_POLICY_VERSION);
        try {
            results.saveAllAndFlush(List.of(ScreeningType.values()).stream()
                    .map(t -> new ScreeningResult(UUID.randomUUID(), applicationId, t, outcomes.get(t), runReference,
                            now, retention)).toList());
            RiskAssessment saved = risks.saveAndFlush(new RiskAssessment(UUID.randomUUID(), applicationId,
                    a.rating(), a.score(), a.requiresEdd(), version, now, retention));
            events.record(ApplicationEventType.ScreeningCompleted, applicationId, user.id().toString(),
                    Map.of("riskRating", a.rating().name(), "requiresEDD", a.requiresEdd()));
            audit.record(user.id().toString(), "SCREENING_COMPLETED", "RiskAssessment", saved.getId().toString(),
                    applicationId, AuditSeverity.INFO, Map.of("riskRating", a.rating().name(),
                            "riskScore", a.score(), "requiresEDD", a.requiresEdd()));
            return mapper.toResponse(saved);
        } catch (DataAccessException e) {
            throw new ConflictException("SCREENING_ALREADY_RUN", "Screening has already been run.");
        }
    }
}
