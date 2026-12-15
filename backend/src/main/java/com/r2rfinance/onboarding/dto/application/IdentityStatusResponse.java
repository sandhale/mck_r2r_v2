package com.r2rfinance.onboarding.dto.application;

import java.time.Instant;
import java.time.LocalDate;

/** Latest identity state on an application: the recorded outcome and, once sent, the fallback document summary. */
public record IdentityStatusResponse(String verificationResult, Instant verifiedAt, boolean fallbackAvailable,
                                     DocumentSummary document) {

    /** Metadata only; the protected reference is never returned. */
    public record DocumentSummary(String documentType, LocalDate expiryDate) { }
}
