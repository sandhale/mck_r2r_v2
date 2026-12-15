package com.r2rfinance.onboarding.dto.auth;

import java.time.Instant;

public record LoginResponse(String token, Instant expiresAt, UserResponse user) { }
