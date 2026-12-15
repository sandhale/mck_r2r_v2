package com.r2rfinance.onboarding.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.r2rfinance.onboarding.adapter.RulesEnginePort;
import com.r2rfinance.onboarding.adapter.RulesEnginePort.EligibilityOutcome;
import com.r2rfinance.onboarding.adapter.SandboxRulesEngineAdapter;
import com.r2rfinance.onboarding.dto.application.AddressInput;
import com.r2rfinance.onboarding.dto.application.DeclarationInput;
import com.r2rfinance.onboarding.dto.application.DetailsSubmission;
import com.r2rfinance.onboarding.exception.ServiceUnavailableException;
import com.r2rfinance.onboarding.model.EligibilityAssessment;
import com.r2rfinance.onboarding.model.PolicyKey;
import com.r2rfinance.onboarding.repository.EligibilityAssessmentRepository;
import com.r2rfinance.onboarding.repository.PolicyKeyRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;

class EligibilityServiceTest {

    private final Clock clock = Clock.fixed(Instant.parse("2026-06-01T10:00:00Z"), ZoneOffset.UTC);
    private final PolicyKeyRepository policies = mock(PolicyKeyRepository.class);
    private final EligibilityAssessmentRepository assessments = mock(EligibilityAssessmentRepository.class);
    @SuppressWarnings("unchecked")
    private final ObjectProvider<RulesEnginePort> provider = mock(ObjectProvider.class);

    @BeforeEach
    void setUp() {
        when(assessments.save(any(EligibilityAssessment.class))).thenAnswer(i -> i.getArgument(0));
        when(policies.findById("eligibility.rules.version")).thenReturn(Optional.of(new PolicyKey("k", "2026.1")));
    }

    private static DetailsSubmission details(LocalDate dob, String ownAccount) {
        return new DetailsSubmission("A", "B", dob,
                List.of(new AddressInput("1 St", null, "Leeds", "LS1", "GB", LocalDate.of(2020, 1, 1), null)),
                List.of(new DeclarationInput("declaration-own-account", ownAccount)));
    }

    private EligibilityService service(RulesEnginePort port) {
        when(provider.getIfAvailable()).thenReturn(port);
        return new EligibilityService(provider, policies, assessments, clock);
    }

    @Test
    void adultOwnAccountIsEligibleAndUsesPolicyRulesVersion() {
        EligibilityAssessment a = service(new SandboxRulesEngineAdapter(clock))
                .assess(UUID.randomUUID(), "CURRENT-STD", details(LocalDate.of(1996, 3, 14), "YES"));
        assertThat(a.isEligible()).isTrue();
        assertThat(a.getRulesVersion()).isEqualTo("2026.1");
        assertThat(a.getAssessedAt()).isEqualTo(clock.instant());
    }

    @Test
    void underEighteenIsIneligible() {
        assertThat(service(new SandboxRulesEngineAdapter(clock))
                .assess(UUID.randomUUID(), "CURRENT-STD", details(LocalDate.of(2010, 1, 1), "YES")).isEligible())
                .isFalse();
    }

    @Test
    void notOwnAccountIsIneligible() {
        assertThat(service(new SandboxRulesEngineAdapter(clock))
                .assess(UUID.randomUUID(), "CURRENT-STD", details(LocalDate.of(1990, 1, 1), "NO")).isEligible())
                .isFalse();
    }

    @Test
    void adapterFailureIsTranslatedWithoutLeakingDetail() {
        RulesEnginePort failing = mock(RulesEnginePort.class);
        when(failing.evaluate(any())).thenThrow(new IllegalStateException("secret upstream detail"));
        assertThatThrownBy(() -> service(failing).assess(UUID.randomUUID(), "CURRENT-STD",
                details(LocalDate.of(1990, 1, 1), "YES")))
                .isInstanceOf(ServiceUnavailableException.class)
                .hasMessageNotContaining("secret");
    }

    @Test
    void missingAdapterIsUnavailable() {
        assertThatThrownBy(() -> service(null).assess(UUID.randomUUID(), "CURRENT-STD",
                details(LocalDate.of(1990, 1, 1), "YES"))).isInstanceOf(ServiceUnavailableException.class);
    }

    @SuppressWarnings("unused")
    private static EligibilityOutcome unused() {
        return null;
    }
}
