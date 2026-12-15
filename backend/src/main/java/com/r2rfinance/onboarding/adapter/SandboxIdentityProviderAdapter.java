package com.r2rfinance.onboarding.adapter;

import com.r2rfinance.onboarding.model.VerificationResult;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Local identity provider: fail- gives FAILED, pending- gives PENDING, error- simulates an outage, else PASSED. */
@Component
@ConditionalOnProperty(prefix = "app.adapters.sandbox", name = "enabled", havingValue = "true")
public class SandboxIdentityProviderAdapter implements IdentityProviderPort {

    public static final String FAIL_PREFIX = "fail-";
    public static final String PENDING_PREFIX = "pending-";
    public static final String ERROR_PREFIX = "error-";

    @Override
    public VerificationResult verify(String digitalReference) {
        if (digitalReference.startsWith(ERROR_PREFIX)) {
            throw new IllegalStateException("sandbox identity provider unavailable");
        }
        if (digitalReference.startsWith(FAIL_PREFIX)) {
            return VerificationResult.FAILED;
        }
        if (digitalReference.startsWith(PENDING_PREFIX)) {
            return VerificationResult.PENDING;
        }
        return VerificationResult.PASSED;
    }
}
