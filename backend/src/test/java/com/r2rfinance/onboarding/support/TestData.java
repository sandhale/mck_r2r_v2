package com.r2rfinance.onboarding.support;

import com.r2rfinance.onboarding.model.Role;
import com.r2rfinance.onboarding.model.Session;
import com.r2rfinance.onboarding.model.User;
import java.time.Instant;
import java.util.UUID;

/** Factories for test rows. Times are millisecond-precise because SQLite stores epoch milliseconds. */
public final class TestData {

    public static final Instant T0 = Instant.parse("2026-01-01T10:00:00.123Z");

    private TestData() {
    }

    public static User user(String email, Instant createdAt) {
        // Not a usable password hash: these users never log in.
        return new User(UUID.randomUUID(), email, "Test User", "$2a$12$" + "x".repeat(53), Role.APPLICANT,
                createdAt, 365);
    }

    public static User user() {
        return user("user-" + UUID.randomUUID() + "@r2r.test", T0);
    }

    public static Session session(UUID userId, String tokenHash, Instant issuedAt) {
        return new Session(UUID.randomUUID(), userId, tokenHash, issuedAt, issuedAt.plusSeconds(3600));
    }
}
