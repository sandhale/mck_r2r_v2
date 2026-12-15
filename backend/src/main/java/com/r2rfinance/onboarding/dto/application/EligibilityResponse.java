package com.r2rfinance.onboarding.dto.application;

import java.time.Instant;

public record EligibilityResponse(boolean isEligible, Instant assessedAt) { }
