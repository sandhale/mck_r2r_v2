package com.r2rfinance.onboarding.mapper;

import com.r2rfinance.onboarding.dto.identity.IdentityDocumentResponse;
import com.r2rfinance.onboarding.dto.identity.IdentityVerificationResponse;
import com.r2rfinance.onboarding.model.IdentityDocument;
import com.r2rfinance.onboarding.model.IdentityVerification;
import org.springframework.stereotype.Component;

@Component
public class IdentityMapper {

    public IdentityVerificationResponse toResponse(IdentityVerification v, boolean fallbackAvailable) {
        return new IdentityVerificationResponse(v.getId(), v.getResult().name(), v.getVerifiedAt(), fallbackAvailable);
    }

    public IdentityDocumentResponse toResponse(IdentityDocument d) {
        return new IdentityDocumentResponse(d.getId(), d.getDocumentType().name(), d.getExpiryDate());
    }
}
