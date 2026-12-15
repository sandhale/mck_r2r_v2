package com.r2rfinance.onboarding.dto.screening;

import java.time.Instant;
import java.util.UUID;

public record RiskAssessmentResponse(UUID riskAssessmentId, String riskRating, int riskScore, boolean requiresEDD,
                                     Instant assessedAt) { }
