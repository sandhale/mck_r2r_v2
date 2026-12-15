package com.r2rfinance.onboarding.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.r2rfinance.onboarding.dto.application.ApplicationCreateRequest;
import com.r2rfinance.onboarding.dto.application.CreatedApplication;
import com.r2rfinance.onboarding.exception.ForbiddenException;
import com.r2rfinance.onboarding.exception.NotFoundException;
import com.r2rfinance.onboarding.mapper.ApplicationMapper;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.model.Product;
import com.r2rfinance.onboarding.model.ProductType;
import com.r2rfinance.onboarding.repository.ApplicationRepository;
import com.r2rfinance.onboarding.repository.EligibilityAssessmentRepository;
import com.r2rfinance.onboarding.repository.ProductRepository;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ApplicationServiceTest {

    private final Clock clock = Clock.fixed(Instant.parse("2026-06-01T10:00:00Z"), ZoneOffset.UTC);
    private final ApplicationRepository apps = mock(ApplicationRepository.class);
    private final ProductRepository products = mock(ProductRepository.class);
    private final EligibilityAssessmentRepository assessments = mock(EligibilityAssessmentRepository.class);
    private final ApplicationEventService events = mock(ApplicationEventService.class);
    private final AuditService audit = mock(AuditService.class);
    private final ApplicationService service = new ApplicationService(apps, products, assessments,
            mock(com.r2rfinance.onboarding.repository.IdentityVerificationRepository.class),
            mock(com.r2rfinance.onboarding.repository.IdentityDocumentRepository.class), new ApplicationMapper(), events, audit, clock);
    private final CurrentUser user = new CurrentUser(UUID.randomUUID(), "u@r2r.test", Set.of("APPLICANT"), UUID.randomUUID());

    @Test
    void createWritesApplicationEventAndAudit() {
        when(apps.findByApplicantIdAndIdempotencyKey(user.id(), "k1")).thenReturn(Optional.empty());
        when(products.findByProductCodeAndActiveTrue("CURRENT-STD")).thenReturn(
                Optional.of(new Product("CURRENT-STD", ProductType.CURRENT, "Current account", "LOW", true)));
        when(apps.saveAndFlush(any(Application.class))).thenAnswer(i -> i.getArgument(0));

        CreatedApplication created = service.create(user, new ApplicationCreateRequest("CURRENT-STD"), "k1");

        assertThat(created.replayed()).isFalse();
        assertThat(created.application().lifecycleState()).isEqualTo("STARTED");
        assertThat(created.application().eligibility()).isNull();
        verify(events).record(eq(ApplicationEventType.ApplicationStarted), eq(created.application().applicationId()),
                any(), any());
        verify(audit).record(any(), eq("APPLICATION_CREATED"), any(), any(), any(), any(), any());
    }

    @Test
    void replayReturnsOriginalWithoutNewRows() {
        Application original = Application.start(UUID.randomUUID(), "CURRENT-STD", user.id(), "k1", clock.instant());
        when(apps.findByApplicantIdAndIdempotencyKey(user.id(), "k1")).thenReturn(Optional.of(original));
        CreatedApplication created = service.create(user, new ApplicationCreateRequest("CURRENT-STD"), "k1");
        assertThat(created.replayed()).isTrue();
        assertThat(created.application().applicationId()).isEqualTo(original.getId());
        verify(apps, never()).saveAndFlush(any());
        verify(events, never()).record(any(), any(), any(), any());
    }

    @Test
    void unknownProductIsNotFound() {
        when(apps.findByApplicantIdAndIdempotencyKey(any(), any())).thenReturn(Optional.empty());
        when(products.findByProductCodeAndActiveTrue("X")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.create(user, new ApplicationCreateRequest("X"), "k"))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void getDistinguishesForbiddenFromNotFound() {
        UUID id = UUID.randomUUID();
        when(apps.findOwned(id, user.id())).thenReturn(Optional.empty());
        when(apps.existsById(id)).thenReturn(true);
        assertThatThrownBy(() -> service.get(user, id)).isInstanceOf(ForbiddenException.class);
        when(apps.existsById(id)).thenReturn(false);
        assertThatThrownBy(() -> service.get(user, id)).isInstanceOf(NotFoundException.class);
    }
}
