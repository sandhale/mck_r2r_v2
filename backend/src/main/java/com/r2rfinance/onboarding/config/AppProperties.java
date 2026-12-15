package com.r2rfinance.onboarding.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Typed application settings (prefix {@code app}). Every value is environment-overridable in application.yml. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(Seed seed, Adapters adapters, Docs docs, Jwt jwt, Security security) {

    public record Seed(boolean enabled, String email, String password, String email2, String password2) { }

    public record Adapters(Sandbox sandbox) {
        public record Sandbox(boolean enabled) { }
    }

    public record Docs(boolean enabled) { }

    /** {@code secret} comes from JWT_SECRET_KEY and has no default; JwtService fails startup when it is blank. */
    public record Jwt(String secret, long ttlMinutes, long inactivityMinutes) { }

    public record Security(int bcryptStrength, int loginMaxFailures, long loginWindowSeconds) { }
}
