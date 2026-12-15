package com.r2rfinance.onboarding.adapter;

import com.r2rfinance.onboarding.model.VerificationResult;

/** Identity provider boundary. Takes an opaque reference and returns one of three normalised outcomes. */
public interface IdentityProviderPort {

    VerificationResult verify(String digitalReference);
}
