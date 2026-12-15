package com.r2rfinance.onboarding.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.r2rfinance.onboarding.dto.application.AddressInput;
import com.r2rfinance.onboarding.dto.application.ApplicationResponse;
import com.r2rfinance.onboarding.dto.application.DeclarationInput;
import com.r2rfinance.onboarding.dto.application.DetailsSubmission;
import com.r2rfinance.onboarding.exception.ConflictException;
import com.r2rfinance.onboarding.mapper.ApplicationMapper;
import com.r2rfinance.onboarding.model.Address;
import com.r2rfinance.onboarding.model.Applicant;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.Declaration;
import com.r2rfinance.onboarding.model.EligibilityAssessment;
import com.r2rfinance.onboarding.repository.AddressRepository;
import com.r2rfinance.onboarding.repository.ApplicantRepository;
import com.r2rfinance.onboarding.repository.ApplicationRepository;
import com.r2rfinance.onboarding.repository.DeclarationRepository;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ApplicantDetailsServiceTest {

    private final Clock clock = Clock.fixed(Instant.parse("2026-06-01T10:00:00Z"), ZoneOffset.UTC);
    private final ApplicationService appService = mock(ApplicationService.class);
    private final ApplicationRepository apps = mock(ApplicationRepository.class);
    private final ApplicantRepository applicants = mock(ApplicantRepository.class);
    private final AddressRepository addresses = mock(AddressRepository.class);
    private final DeclarationRepository declarations = mock(DeclarationRepository.class);
    private final EligibilityService eligibility = mock(EligibilityService.class);
    private final AuditService audit = mock(AuditService.class);
    private final ApplicantDetailsService service = new ApplicantDetailsService(appService, apps, applicants,
            addresses, declarations, eligibility, new ApplicationMapper(), audit, clock);
    private final CurrentUser user = new CurrentUser(UUID.randomUUID(), "u@r2r.test", Set.of("APPLICANT"), UUID.randomUUID());
    private final DetailsSubmission details = new DetailsSubmission("Amara", "Okafor", LocalDate.of(1996, 3, 14),
            List.of(new AddressInput("1 St", null, "Leeds", "LS1", "GB", LocalDate.of(2020, 1, 1), null)),
            List.of(new DeclarationInput("declaration-own-account", "YES")));
    private Application app;

    @BeforeEach
    void setUp() {
        app = Application.start(UUID.randomUUID(), "CURRENT-STD", user.id(), "k", clock.instant());
        when(appService.requireOwned(user.id(), app.getId())).thenReturn(app);
        when(apps.saveAndFlush(any(Application.class))).thenAnswer(i -> i.getArgument(0));
    }

    private EligibilityAssessment assessment(boolean eligible) {
        return new EligibilityAssessment(UUID.randomUUID(), app.getId(), eligible, clock.instant(), "2026.1");
    }

    @Test
    void eligibleReplacesRowsAtomicallyAndCapturesDetails() {
        when(eligibility.assess(eq(app.getId()), eq("CURRENT-STD"), any())).thenReturn(assessment(true));
        ApplicationResponse r = service.submit(user, app.getId(), details);
        assertThat(r.lifecycleState()).isEqualTo("DETAILS_CAPTURED");
        assertThat(r.eligibility().isEligible()).isTrue();
        var order = inOrder(applicants, addresses, declarations);
        order.verify(applicants).deleteByApplicationId(app.getId());
        order.verify(addresses).deleteByApplicationId(app.getId());
        order.verify(declarations).deleteByApplicationId(app.getId());
        verify(applicants).save(any(Applicant.class));
        verify(addresses).save(any(Address.class));
        verify(declarations).save(any(Declaration.class));
        verify(audit).record(any(), eq("DETAILS_SUBMITTED"), any(), any(), any(), any(), any());
    }

    @Test
    void ineligibleKeepsAssessmentAndStaysStarted() {
        when(eligibility.assess(any(), any(), any())).thenReturn(assessment(false));
        ApplicationResponse r = service.submit(user, app.getId(), details);
        assertThat(r.lifecycleState()).isEqualTo("STARTED");
        assertThat(r.eligibility().isEligible()).isFalse();
        verify(audit).record(any(), eq("DETAILS_SUBMITTED"), any(), any(), any(), any(), any());
    }

    @Test
    void wrongStateIsConflictAndWritesNothing() {
        app.captureDetails(clock.instant());
        assertThatThrownBy(() -> service.submit(user, app.getId(), details)).isInstanceOf(ConflictException.class);
        verify(applicants, never()).save(any());
        verify(eligibility, never()).assess(any(), any(), any());
    }
}
