package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.adapter.RulesEnginePort;
import com.r2rfinance.onboarding.adapter.RulesEnginePort.EligibilityOutcome;
import com.r2rfinance.onboarding.adapter.RulesEnginePort.EligibilityRequest;
import com.r2rfinance.onboarding.dto.application.DeclarationInput;
import com.r2rfinance.onboarding.dto.application.DetailsSubmission;
import com.r2rfinance.onboarding.exception.ServiceUnavailableException;
import com.r2rfinance.onboarding.model.EligibilityAssessment;
import com.r2rfinance.onboarding.model.PolicyKey;
import com.r2rfinance.onboarding.repository.EligibilityAssessmentRepository;
import com.r2rfinance.onboarding.repository.PolicyKeyRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Sends minimum data to the rules engine and persists the normalised outcome. No decision logic lives here. */
@Service
public class EligibilityService {

    public static final String RULES_VERSION_KEY = "eligibility.rules.version";
    static final long TIMEOUT_SECONDS = 3;
    private static final Logger LOG = LoggerFactory.getLogger(EligibilityService.class);

    private final ObjectProvider<RulesEnginePort> rulesEngine;
    private final PolicyKeyRepository policies;
    private final EligibilityAssessmentRepository assessments;
    private final Clock clock;
    private final ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor();

    public EligibilityService(ObjectProvider<RulesEnginePort> rulesEngine, PolicyKeyRepository policies,
                              EligibilityAssessmentRepository assessments, Clock clock) {
        this.rulesEngine = rulesEngine;
        this.policies = policies;
        this.assessments = assessments;
        this.clock = clock;
    }

    @Transactional
    public EligibilityAssessment assess(UUID applicationId, String productCode, DetailsSubmission details) {
        RulesEnginePort port = rulesEngine.getIfAvailable();
        if (port == null) {
            throw new ServiceUnavailableException("RULES_ENGINE_UNAVAILABLE", "Eligibility check is unavailable.");
        }
        Map<String, String> declarations = new HashMap<>();
        for (DeclarationInput d : details.declarations()) {
            declarations.put(d.declarationType(), d.declaredValue());
        }
        EligibilityRequest request = new EligibilityRequest(productCode, details.dateOfBirth(), declarations,
                LocalDate.now(clock.withZone(ZoneOffset.UTC)));
        EligibilityOutcome outcome = call(port, request);
        String version = policies.findById(RULES_VERSION_KEY).map(PolicyKey::getValue).orElse(outcome.rulesVersion());
        return assessments.save(new EligibilityAssessment(UUID.randomUUID(), applicationId, outcome.eligible(),
                outcome.assessedAt() == null ? clock.instant().truncatedTo(ChronoUnit.MILLIS)
                        : outcome.assessedAt().truncatedTo(ChronoUnit.MILLIS), version));
    }

    private EligibilityOutcome call(RulesEnginePort port, EligibilityRequest request) {
        try {
            return CompletableFuture.supplyAsync(() -> port.evaluate(request), executor)
                    .get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
        } catch (TimeoutException e) {
            LOG.warn("Rules engine timed out");
            throw new ServiceUnavailableException("RULES_ENGINE_TIMEOUT", "Eligibility check timed out.");
        } catch (ExecutionException e) {
            LOG.warn("Rules engine failed [{}]", e.getCause() == null ? "unknown" : e.getCause().getClass().getSimpleName());
            throw new ServiceUnavailableException("RULES_ENGINE_UNAVAILABLE", "Eligibility check is unavailable.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ServiceUnavailableException("RULES_ENGINE_UNAVAILABLE", "Eligibility check was interrupted.");
        }
    }
}
