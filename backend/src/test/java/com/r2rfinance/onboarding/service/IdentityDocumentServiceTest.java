package com.r2rfinance.onboarding.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.r2rfinance.onboarding.dto.identity.IdentityDocumentCreate;
import com.r2rfinance.onboarding.dto.identity.IdentityDocumentResponse;
import com.r2rfinance.onboarding.exception.BadRequestException;
import com.r2rfinance.onboarding.exception.ConflictException;
import com.r2rfinance.onboarding.mapper.IdentityMapper;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.IdentityDocument;
import com.r2rfinance.onboarding.model.IdentityVerification;
import com.r2rfinance.onboarding.model.LifecycleState;
import com.r2rfinance.onboarding.model.PolicyKey;
import com.r2rfinance.onboarding.model.VerificationResult;
import com.r2rfinance.onboarding.repository.IdentityDocumentRepository;
import com.r2rfinance.onboarding.repository.IdentityVerificationRepository;
import com.r2rfinance.onboarding.repository.PolicyKeyRepository;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class IdentityDocumentServiceTest {

    private static final Instant NOW = Instant.parse("2026-03-01T10:00:00Z");
    private final ApplicationService applications = mock(ApplicationService.class);
    private final IdentityVerificationRepository verifications = mock(IdentityVerificationRepository.class);
    private final IdentityDocumentRepository documents = mock(IdentityDocumentRepository.class);
    private final PolicyKeyRepository policies = mock(PolicyKeyRepository.class);
    private final AuditService audit = mock(AuditService.class);
    private final CurrentUser user = new CurrentUser(UUID.randomUUID(), "a@r2r.test", Set.of(), UUID.randomUUID());
    private final UUID appId = UUID.randomUUID();
    private final IdentityDocumentService service = new IdentityDocumentService(applications, verifications, documents,
            policies, audit, new IdentityMapper(), Clock.fixed(NOW, ZoneOffset.UTC));
    private Application app;

    @BeforeEach
    void setUp() {
        app = Application.start(appId, "CURRENT-STD", user.id(), "k", NOW);
        app.captureDetails(NOW);
        app.beginIdentity(NOW);
        when(applications.requireOwned(user.id(), appId)).thenReturn(app);
        when(policies.findById(IdentityDocumentService.DOCUMENT_TYPES_KEY))
                .thenReturn(Optional.of(new PolicyKey(IdentityDocumentService.DOCUMENT_TYPES_KEY,
                        "PASSPORT,DRIVING_LICENCE")));
        when(documents.save(any(IdentityDocument.class))).thenAnswer(i -> i.getArgument(0));
    }

    private void latest(VerificationResult result) {
        when(verifications.findFirstByApplicationIdOrderByCreatedAtDesc(appId)).thenReturn(Optional.of(
                new IdentityVerification(UUID.randomUUID(), appId, result, NOW, "r", NOW, 1)));
    }

    private IdentityDocumentCreate doc(String type, LocalDate expiry) {
        return new IdentityDocumentCreate(type, expiry, "vault://doc-1");
    }

    @Test
    void recordsMetadataAfterFailureWithoutChangingState() {
        latest(VerificationResult.FAILED);
        IdentityDocumentResponse r = service.record(user, appId, doc("PASSPORT", LocalDate.of(2030, 1, 1)));
        assertThat(r.documentType()).isEqualTo("PASSPORT");
        assertThat(r.expiryDate()).isEqualTo(LocalDate.of(2030, 1, 1));
        assertThat(app.getLifecycleState()).isEqualTo(LifecycleState.IDENTITY_PENDING);
        verify(audit).record(any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    void rejectedWithoutAFailedVerification() {
        latest(VerificationResult.PENDING);
        assertThatThrownBy(() -> service.record(user, appId, doc("PASSPORT", LocalDate.of(2030, 1, 1))))
                .isInstanceOf(ConflictException.class);
        verify(documents, never()).save(any());
    }

    @Test
    void rejectedWhenThereIsNoVerificationAtAll() {
        when(verifications.findFirstByApplicationIdOrderByCreatedAtDesc(appId)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.record(user, appId, doc("PASSPORT", LocalDate.of(2030, 1, 1))))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void onlyPolicyDocumentTypesAreAccepted() {
        latest(VerificationResult.FAILED);
        assertThatThrownBy(() -> service.record(user, appId, doc("NATIONAL_ID", LocalDate.of(2030, 1, 1))))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void expiryMustBeInTheFuture() {
        latest(VerificationResult.FAILED);
        assertThatThrownBy(() -> service.record(user, appId, doc("PASSPORT", LocalDate.of(2026, 3, 1))))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.record(user, appId, doc("DRIVING_LICENCE", LocalDate.of(2020, 1, 1))))
                .isInstanceOf(BadRequestException.class);
    }
}
