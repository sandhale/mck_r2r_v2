package com.r2rfinance.onboarding.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.r2rfinance.onboarding.adapter.IdentityProviderPort;
import com.r2rfinance.onboarding.dto.identity.IdentityVerificationRequest;
import com.r2rfinance.onboarding.dto.identity.IdentityVerificationResponse;
import com.r2rfinance.onboarding.exception.BadGatewayException;
import com.r2rfinance.onboarding.exception.ServiceUnavailableException;
import com.r2rfinance.onboarding.model.VerificationResult;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.beans.factory.ObjectProvider;

class IdentityServiceTest {

    private final IdentityProviderPort port = mock(IdentityProviderPort.class);
    @SuppressWarnings("unchecked")
    private final ObjectProvider<IdentityProviderPort> provider = mock(ObjectProvider.class);
    private final IdentityRecorder recorder = mock(IdentityRecorder.class);
    private final CurrentUser user = new CurrentUser(UUID.randomUUID(), "a@r2r.test", Set.of(), UUID.randomUUID());
    private final UUID appId = UUID.randomUUID();
    private final IdentityRecorder.Attempt attempt = new IdentityRecorder.Attempt(UUID.randomUUID(), appId);
    private final IdentityVerificationRequest request = new IdentityVerificationRequest("ref-1");

    private IdentityService service(long timeoutMillis) {
        when(provider.getIfAvailable()).thenReturn(port);
        when(recorder.begin(user, appId, "ref-1")).thenReturn(attempt);
        return new IdentityService(provider, recorder, new ProviderCall(timeoutMillis));
    }

    @Test
    void pendingStateIsCommittedBeforeTheProviderIsCalled() {
        IdentityService service = service(1000);
        when(port.verify("ref-1")).thenReturn(VerificationResult.PASSED);
        IdentityVerificationResponse expected = new IdentityVerificationResponse(attempt.verificationId(), "PASSED",
                Instant.now(), false);
        when(recorder.complete(user, attempt, VerificationResult.PASSED)).thenReturn(expected);

        assertThat(service.verify(user, appId, request)).isSameAs(expected);

        InOrder order = inOrder(recorder, port);
        order.verify(recorder).begin(user, appId, "ref-1");
        order.verify(port).verify("ref-1");
        order.verify(recorder).complete(user, attempt, VerificationResult.PASSED);
    }

    @Test
    void providerTimeoutGivesBadGatewayAndKeepsPriorState() {
        IdentityService service = service(100);
        when(port.verify("ref-1")).thenAnswer(i -> {
            Thread.sleep(2000);
            return VerificationResult.PASSED;
        });
        assertThatThrownBy(() -> service.verify(user, appId, request)).isInstanceOf(BadGatewayException.class)
                .satisfies(e -> assertThat(((BadGatewayException) e).getStatus()).isEqualTo(502));
        verify(recorder).providerFailed(user, attempt);
        verify(recorder, never()).complete(any(), any(), any());
    }

    @Test
    void providerErrorHidesDetail() {
        IdentityService service = service(1000);
        when(port.verify("ref-1")).thenThrow(new IllegalStateException("secret vendor detail"));
        assertThatThrownBy(() -> service.verify(user, appId, request)).isInstanceOf(BadGatewayException.class)
                .hasMessageNotContaining("vendor");
        verify(recorder, never()).complete(any(), any(), any());
    }

    @Test
    void missingAdapterGivesServiceUnavailableBeforeAnyWrite() {
        when(provider.getIfAvailable()).thenReturn(null);
        IdentityService service = new IdentityService(provider, recorder, new ProviderCall(100));
        assertThatThrownBy(() -> service.verify(user, appId, request)).isInstanceOf(ServiceUnavailableException.class);
        verify(recorder, never()).begin(any(), any(), any());
    }

    @Test
    void failedAndPendingOutcomesAreRecorded() {
        IdentityService service = service(1000);
        when(port.verify("ref-1")).thenReturn(VerificationResult.FAILED);
        service.verify(user, appId, request);
        verify(recorder).complete(user, attempt, VerificationResult.FAILED);
    }
}
