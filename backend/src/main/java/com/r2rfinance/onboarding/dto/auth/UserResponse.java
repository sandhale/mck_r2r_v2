package com.r2rfinance.onboarding.dto.auth;

import java.util.UUID;

public record UserResponse(UUID id, String email, String displayName, String role) { }
