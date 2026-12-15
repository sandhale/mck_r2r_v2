package com.r2rfinance.onboarding.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.r2rfinance.onboarding.adapter.ScreeningProviderPort;
import com.r2rfinance.onboarding.dto.screening.RiskAssessmentResponse;
import com.r2rfinance.onboarding.dto.screening.ScreeningRunRequest;
import com.r2rfinance.onboarding.exception.BadGatewayException;
import com.r2rfinance.onboarding.exception.ConflictException;
import com.r2rfinance.onboarding.model.MatchOutcome;
import com.r2rfinance.onboarding.model.ScreeningType;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.time.Instant;
import java.util.EnumMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.ObjectProvider;

class ScreeningServiceTest {

    private final ScreeningProviderPort port = mock(ScreeningProviderPort.class);
    @SuppressWarnings("unchecked")
    private final ObjectProvider<ScreeningProviderPort> provider = mock(ObjectProvider.class);
    private final ScreeningRecorder recorder = mock(ScreeningRecorder.class);
    private final CurrentUser user = new CurrentUser(UUID.randomUUID(), "a@r2r.test", Set.of(), UUID.randomUUID());
    private final UUID appId = UUID.randomUUID();
    private final ScreeningRunRequest request = new ScreeningRunRequest("run-1");
    private final ScreeningService service;

    ScreeningServiceTest() {
        when(provider.getIfAvailable()).thenReturn(port);
        service = new ScreeningService(provider, recorder, new ProviderCall(500));
    }

    private static Map<ScreeningType, MatchOutcome> clear() {
        Map<ScreeningType, MatchOutcome> m = new EnumMap<>(ScreeningType.class);
        for (ScreeningType t : ScreeningType.values()) {
            m.put(t, MatchOutcome.CLEAR);
        }
        return m;
    }

    @Test
    void completeAnswerIsPersistedOnce() {
        Map<ScreeningType, MatchOutcome> outcomes = clear();
        when(port.screen("run-1")).thenReturn(outcomes);
        RiskAssessmentResponse expected = new RiskAssessmentResponse(UUID.randomUUID(), "LOW", 10, false, Instant.now());
        when(recorder.persist(user, appId, "run-1", outcomes)).thenReturn(expected);
        assertThat(service.run(user, appId, request)).isSameAs(expected);
        verify(recorder).requireScreenable(user, appId);
    }

    @Test
    void incompleteAnswerFailsWithoutPersisting() {
        Map<ScreeningType, MatchOutcome> partial = clear();
        partial.remove(ScreeningType.PEP);
        when(port.screen("run-1")).thenReturn(partial);
        assertThatThrownBy(() -> service.run(user, appId, request)).isInstanceOf(BadGatewayException.class);
        verify(recorder, never()).persist(any(), any(), any(), any());
    }

    @Test
    void providerFailureFailsWithoutPersisting() {
        when(port.screen("run-1")).thenThrow(new IllegalStateException("vendor detail"));
        assertThatThrownBy(() -> service.run(user, appId, request)).isInstanceOf(BadGatewayException.class)
                .hasMessageNotContaining("vendor");
        verify(recorder, never()).persist(any(), any(), any(), any());
    }

    @Test
    void preconditionFailureNeverCallsTheProvider() {
        Mockito.doThrow(new ConflictException("INVALID_STATE", "no")).when(recorder).requireScreenable(user, appId);
        assertThatThrownBy(() -> service.run(user, appId, request)).isInstanceOf(ConflictException.class);
        verify(port, never()).screen(any());
    }
}
