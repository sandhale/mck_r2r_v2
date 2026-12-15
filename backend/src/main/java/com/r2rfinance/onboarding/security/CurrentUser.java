package com.r2rfinance.onboarding.security;

import java.util.Set;
import java.util.UUID;

/** The authenticated caller, as resolved from the SecurityContext. {@code sessionId} identifies the session row. */
public record CurrentUser(UUID id, String email, Set<String> roles, UUID sessionId) { }
