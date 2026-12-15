package com.r2rfinance.onboarding.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.r2rfinance.onboarding.config.AppProperties;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static JwtService service(String secret) {
        return new JwtService(new AppProperties(null, null, null, new AppProperties.Jwt(secret, 480, 30), null),
                new ObjectMapper());
    }

    private final JwtService jwt = service("unit-test-secret-0123456789-abcdefghijklmnop");
    private final Instant now = Instant.parse("2026-03-01T10:00:00Z");

    @Test
    void roundTripCarriesExpiry() {
        UUID u = UUID.randomUUID(), s = UUID.randomUUID();
        String token = jwt.issue(u, s, now, now.plusSeconds(60));
        var claims = jwt.parse(token, now).orElseThrow();
        assertThat(claims.userId()).isEqualTo(u);
        assertThat(claims.sessionId()).isEqualTo(s);
        assertThat(claims.expiresAt()).isEqualTo(now.plusSeconds(60));
    }

    @Test
    void expiredTamperedAndForeignTokensAreRejected() {
        String token = jwt.issue(UUID.randomUUID(), UUID.randomUUID(), now, now.plusSeconds(60));
        assertThat(jwt.parse(token, now.plusSeconds(61))).isEmpty();
        String[] p = token.split("\\.");
        assertThat(jwt.parse(p[0] + "." + p[1] + "." + "AAAA", now)).isEmpty();
        assertThat(jwt.parse("garbage", now)).isEmpty();
        assertThat(service("another-secret-0123456789-abcdefghijklmnopqr").parse(token, now)).isEmpty();
    }

    @Test
    void blankOrShortSecretFailsAtStartup() {
        assertThatThrownBy(() -> service("")).hasMessageContaining("JWT_SECRET_KEY");
        assertThatThrownBy(() -> service("short")).hasMessageContaining("JWT_SECRET_KEY");
    }
}
