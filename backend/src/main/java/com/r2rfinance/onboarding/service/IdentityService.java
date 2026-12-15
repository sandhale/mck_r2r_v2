package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.adapter.IdentityProviderPort;
import com.r2rfinance.onboarding.dto.identity.IdentityVerificationRequest;
import com.r2rfinance.onboarding.dto.identity.IdentityVerificationResponse;
import com.r2rfinance.onboarding.exception.BadGatewayException;
import com.r2rfinance.onboarding.exception.ServiceUnavailableException;
import com.r2rfinance.onboarding.model.VerificationResult;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.util.UUID;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

/**
 * Orchestrates a digital identity check. Deliberately NOT transactional: the PENDING state is committed by
 * {@link IdentityRecorder#begin} before the provider is called, and the outcome by a second transaction after it.
 */
@Service
public class IdentityService {

    private final ObjectProvider<IdentityProviderPort> provider;
    private final IdentityRecorder recorder;
    private final ProviderCall providerCall;

    public IdentityService(ObjectProvider<IdentityProviderPort> provider, IdentityRecorder recorder,
                           ProviderCall providerCall) {
        this.provider = provider;
        this.recorder = recorder;
        this.providerCall = providerCall;
    }

    public IdentityVerificationResponse verify(CurrentUser user, UUID applicationId,
                                               IdentityVerificationRequest request) {
        IdentityProviderPort port = provider.getIfAvailable();
        if (port == null) {
            throw new ServiceUnavailableException("IDENTITY_PROVIDER_UNAVAILABLE",
                    "Identity verification is unavailable.");
        }
        IdentityRecorder.Attempt attempt = recorder.begin(user, applicationId, request.digitalReference());
        VerificationResult outcome;
        try {
            outcome = providerCall.call("IDENTITY_PROVIDER", () -> port.verify(request.digitalReference()));
            if (outcome == null) {
                throw new BadGatewayException("IDENTITY_PROVIDER_UNAVAILABLE",
                        "The external check is unavailable. Please try again.");
            }
        } catch (BadGatewayException e) {
            recorder.providerFailed(user, attempt);
            throw e;
        }
        return recorder.complete(user, attempt, outcome);
    }
}
