package com.r2rfinance.onboarding.dto.identity;

import java.time.Instant;
import java.util.UUID;

public record IdentityVerificationResponse(UUID verificationId, String verificationResult, Instant verifiedAt,
                                           boolean fallbackAvailable) { }
