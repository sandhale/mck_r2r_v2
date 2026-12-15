package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.adapter.ScreeningProviderPort;
import com.r2rfinance.onboarding.dto.screening.RiskAssessmentResponse;
import com.r2rfinance.onboarding.dto.screening.ScreeningRunRequest;
import com.r2rfinance.onboarding.exception.BadGatewayException;
import com.r2rfinance.onboarding.exception.ServiceUnavailableException;
import com.r2rfinance.onboarding.model.MatchOutcome;
import com.r2rfinance.onboarding.model.ScreeningType;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

/**
 * Runs sanctions, PEP and adverse-media screening. The provider is called outside any database transaction; only a
 * complete answer (all three types) reaches {@link ScreeningRecorder#persist}, so a failure persists nothing.
 */
@Service
public class ScreeningService {

    private final ObjectProvider<ScreeningProviderPort> provider;
    private final ScreeningRecorder recorder;
    private final ProviderCall providerCall;

    public ScreeningService(ObjectProvider<ScreeningProviderPort> provider, ScreeningRecorder recorder,
                            ProviderCall providerCall) {
        this.provider = provider;
        this.recorder = recorder;
        this.providerCall = providerCall;
    }

    public RiskAssessmentResponse run(CurrentUser user, UUID applicationId, ScreeningRunRequest request) {
        ScreeningProviderPort port = provider.getIfAvailable();
        if (port == null) {
            throw new ServiceUnavailableException("SCREENING_PROVIDER_UNAVAILABLE", "Screening is unavailable.");
        }
        recorder.requireScreenable(user, applicationId);
        Map<ScreeningType, MatchOutcome> outcomes =
                providerCall.call("SCREENING_PROVIDER", () -> port.screen(request.runReference()));
        if (outcomes == null) {
            throw incomplete();
        }
        for (ScreeningType type : ScreeningType.values()) {
            if (outcomes.get(type) == null) {
                throw incomplete();
            }
        }
        return recorder.persist(user, applicationId, request.runReference(), outcomes);
    }

    private static BadGatewayException incomplete() {
        return new BadGatewayException("SCREENING_PROVIDER_INCOMPLETE",
                "The external check returned an incomplete answer. Please try again.");
    }
}
