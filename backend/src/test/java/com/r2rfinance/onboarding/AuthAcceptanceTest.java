package com.r2rfinance.onboarding;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.r2rfinance.onboarding.repository.AuditLogRepository;
import com.r2rfinance.onboarding.security.LoginRateLimiter;
import com.r2rfinance.onboarding.support.AuthTestSupport;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import com.r2rfinance.onboarding.support.IntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

@IntegrationTest
class AuthAcceptanceTest {

    @Autowired TestRestTemplate rest;
    @Autowired LoginRateLimiter limiter;
    @Autowired AuditLogRepository auditLogs;

    private AuthTestSupport auth;

    @BeforeEach
    void setUp() {
        limiter.clear();
        auth = new AuthTestSupport(rest);
    }

    private ResponseEntity<String> me(String token) {
        return rest.exchange("/api/v1/auth/me", HttpMethod.GET,
                new HttpEntity<>(token == null ? null : auth.bearer(token)), String.class);
    }

    @Test
    void loginReturnsTokenExpiryAndUser() {
        ResponseEntity<String> r = auth.loginRaw(Persona.APPLICANT_1.email(), Persona.APPLICANT_1.password(), null);
        assertThat(r.getStatusCode().value()).isEqualTo(200);
        JsonNode body = AuthTestSupport.json(r.getBody());
        assertThat(body.get("token").asText()).isNotBlank();
        assertThat(body.get("expiresAt").asText()).isNotBlank();
        assertThat(body.get("user").get("email").asText()).isEqualTo(Persona.APPLICANT_1.email());
        assertThat(body.get("user").has("passwordHash")).isFalse();
    }

    @Test
    void wrongPasswordIs401ProblemWithCorrelationId() {
        ResponseEntity<String> r = auth.loginRaw(Persona.APPLICANT_1.email(), "wrong-password", "10.0.0.1");
        assertThat(r.getStatusCode().value()).isEqualTo(401);
        assertThat(r.getHeaders().getContentType().toString()).startsWith("application/problem+json");
        JsonNode body = AuthTestSupport.json(r.getBody());
        assertThat(body.get("status").asInt()).isEqualTo(401);
        assertThat(body.get("code").asText()).isNotBlank();
        assertThat(body.get("correlationId").asText()).isNotBlank();
        assertThat(body.get("errors").isArray()).isTrue();
        assertThat(r.getHeaders().getFirst("X-Correlation-ID")).isEqualTo(body.get("correlationId").asText());
    }

    @Test
    void sixthRapidFailureIsRateLimited() {
        String ip = "10.0.0." + (int) (Math.random() * 200 + 10);
        for (int i = 0; i < 5; i++) {
            assertThat(auth.loginRaw(Persona.APPLICANT_1.email(), "nope", ip).getStatusCode().value()).isEqualTo(401);
        }
        ResponseEntity<String> sixth = auth.loginRaw(Persona.APPLICANT_1.email(), "nope", ip);
        assertThat(sixth.getStatusCode().value()).isEqualTo(429);
        assertThat(sixth.getHeaders().getFirst("Retry-After")).isNotNull();
        assertThat(AuthTestSupport.json(sixth.getBody()).get("code").asText()).isEqualTo("RATE_LIMITED");
        // other client IP is unaffected
        assertThat(auth.loginRaw(Persona.APPLICANT_1.email(), Persona.APPLICANT_1.password(), "10.9.9.9")
                .getStatusCode().value()).isEqualTo(200);
    }

    @Test
    void logoutRevokesTheToken() {
        String token = auth.login(Persona.APPLICANT_2);
        assertThat(me(token).getStatusCode().value()).isEqualTo(200);
        ResponseEntity<String> out = rest.exchange("/api/v1/auth/logout", HttpMethod.POST,
                new HttpEntity<>(auth.bearer(token)), String.class);
        assertThat(out.getStatusCode().value()).isEqualTo(204);
        assertThat(me(token).getStatusCode().value()).isEqualTo(401);
    }

    @Test
    void protectedRouteWithoutOrWithGarbageTokenIs401() {
        assertThat(me(null).getStatusCode().value()).isEqualTo(401);
        assertThat(me("not.a.jwt").getStatusCode().value()).isEqualTo(401);
    }

    @Test
    void securityHeadersArePresent() {
        ResponseEntity<String> r = rest.getForEntity("/actuator/health/liveness", String.class);
        assertThat(r.getHeaders().getFirst("X-Content-Type-Options")).isEqualTo("nosniff");
        assertThat(r.getHeaders().getFirst("X-Frame-Options")).isNotNull();
        assertThat(r.getHeaders().getFirst("Strict-Transport-Security")).contains("max-age");
        assertThat(r.getHeaders().getFirst("Access-Control-Allow-Origin")).isNull();
    }

    @Test
    void validationFailureIsProblemWithFieldErrors() {
        ResponseEntity<String> r = auth.loginRaw("", "", null);
        assertThat(r.getStatusCode().value()).isEqualTo(400);
        JsonNode body = AuthTestSupport.json(r.getBody());
        assertThat(body.get("code").asText()).isEqualTo("VALIDATION_FAILED");
        assertThat(body.get("errors").size()).isGreaterThan(0);
        assertThat(body.get("errors").get(0).has("field")).isTrue();
    }

    @Test
    void inboundCorrelationIdIsEchoed() {
        String id = "corr-" + UUID.randomUUID();
        org.springframework.http.HttpHeaders h = new org.springframework.http.HttpHeaders();
        h.set("X-Correlation-ID", id);
        ResponseEntity<String> r = rest.exchange("/api/v1/auth/me", HttpMethod.GET, new HttpEntity<>(h), String.class);
        assertThat(r.getHeaders().getFirst("X-Correlation-ID")).isEqualTo(id);
        assertThat(AuthTestSupport.json(r.getBody()).get("correlationId").asText()).isEqualTo(id);
    }

    @Test
    void failedLoginIsAuditedWithoutRawEmail() {
        auth.loginRaw(Persona.APPLICANT_1.email(), "wrong", "10.1.1.1");
        var rows = auditLogs.findByActionOrderByIdAsc("LOGIN_FAILED");
        assertThat(rows).isNotEmpty();
        assertThat(rows).noneMatch(a -> a.getMetadata() != null && a.getMetadata().contains(Persona.APPLICANT_1.email()));
    }

    @Test
    void unknownRouteIsProblem404() {
        String token = auth.login(Persona.APPLICANT_1);
        ResponseEntity<String> r = rest.exchange("/api/v1/nothing-here", HttpMethod.GET,
                new HttpEntity<>(auth.bearer(token)), String.class);
        assertThat(r.getStatusCode().value()).isEqualTo(404);
        assertThat(AuthTestSupport.json(r.getBody()).get("correlationId").asText()).isNotBlank();
    }
}
