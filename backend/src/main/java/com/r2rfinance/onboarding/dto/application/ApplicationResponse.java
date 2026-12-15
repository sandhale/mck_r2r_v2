package com.r2rfinance.onboarding.dto.application;

import java.time.Instant;
import java.util.UUID;

/** LLD Application plus the additive, nullable eligibility and identity blocks. */
public record ApplicationResponse(UUID applicationId, String productCode, String lifecycleState, Instant createdAt,
                                  Instant updatedAt, long version, EligibilityResponse eligibility,
                                  IdentityStatusResponse identity) {

    public ApplicationResponse withIdentity(IdentityStatusResponse identityStatus) {
        return new ApplicationResponse(applicationId, productCode, lifecycleState, createdAt, updatedAt, version,
                eligibility, identityStatus);
    }
}
