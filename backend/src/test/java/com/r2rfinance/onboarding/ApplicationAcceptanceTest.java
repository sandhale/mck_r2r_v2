package com.r2rfinance.onboarding;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.r2rfinance.onboarding.model.ApplicationEvent;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.repository.ApplicationEventRepository;
import com.r2rfinance.onboarding.repository.AuditLogRepository;
import com.r2rfinance.onboarding.seed.ApplicationSeeder;
import com.r2rfinance.onboarding.support.AuthTestSupport;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import com.r2rfinance.onboarding.support.IntegrationTest;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

@IntegrationTest
class ApplicationAcceptanceTest {

    @Autowired TestRestTemplate rest;
    @Autowired ApplicationEventRepository events;
    @Autowired AuditLogRepository audits;

    private AuthTestSupport auth;
    private String token;

    @BeforeEach
    void setUp() {
        auth = new AuthTestSupport(rest);
        token = auth.login(Persona.APPLICANT_1);
    }

    private HttpHeaders headers(String key, String correlation) {
        HttpHeaders h = auth.bearer(token);
        h.setContentType(MediaType.APPLICATION_JSON);
        if (key != null) {
            h.set("Idempotency-Key", key);
        }
        if (correlation != null) {
            h.set("X-Correlation-ID", correlation);
        }
        return h;
    }

    private ResponseEntity<String> create(String product, String key, String correlation) {
        return rest.exchange("/api/v1/applications", HttpMethod.POST,
                new HttpEntity<>(Map.of("productCode", product), headers(key, correlation)), String.class);
    }

    private ResponseEntity<String> details(String id, Map<String, Object> body) {
        return rest.exchange("/api/v1/applications/" + id + "/details", HttpMethod.PUT,
                new HttpEntity<>(body, headers(null, null)), String.class);
    }

    private static Map<String, Object> validDetails(String dob, String ownAccount) {
        return Map.of("givenName", "Amara", "familyName", "Okafor", "dateOfBirth", dob,
                "addresses", List.of(Map.of("line1", "12 Marlow Court", "city", "Leeds", "postcode", "LS1 4AP",
                        "countryCode", "GB", "fromDate", "2023-09-01")),
                "declarations", List.of(Map.of("declarationType", "declaration-own-account", "declaredValue", ownAccount)));
    }

    @Test
    void createReplayGetAndAuditEvent() {
        String key = "accept-" + UUID.randomUUID();
        String correlation = "corr-" + UUID.randomUUID();
        ResponseEntity<String> first = create("CURRENT-STD", key, correlation);
        assertThat(first.getStatusCode().value()).isEqualTo(201);
        JsonNode body = AuthTestSupport.json(first.getBody());
        String id = body.get("applicationId").asText();
        assertThat(body.get("lifecycleState").asText()).isEqualTo("STARTED");
        assertThat(body.get("eligibility").isNull()).isTrue();

        ResponseEntity<String> replay = create("CURRENT-STD", key, null);
        assertThat(AuthTestSupport.json(replay.getBody()).get("applicationId").asText()).isEqualTo(id);

        List<ApplicationEvent> started = events.findAll().stream()
                .filter(e -> e.getApplicationId().toString().equals(id)
                        && e.getEventType() == ApplicationEventType.ApplicationStarted).toList();
        assertThat(started).hasSize(1);
        assertThat(started.get(0).getCorrelationId()).isEqualTo(correlation);
        assertThat(audits.findAll().stream().filter(a -> "APPLICATION_CREATED".equals(a.getAction())
                && id.equals(a.getEntityId()))).hasSize(1);

        ResponseEntity<String> get = rest.exchange("/api/v1/applications/" + id, HttpMethod.GET,
                new HttpEntity<>(auth.bearer(token)), String.class);
        assertThat(get.getStatusCode().value()).isEqualTo(200);
    }

    @Test
    void validationAndAuthErrors() {
        assertThat(create("NOPE", "k-" + UUID.randomUUID(), null).getStatusCode().value()).isEqualTo(404);
        assertThat(create("CURRENT-STD", null, null).getStatusCode().value()).isEqualTo(400);
        assertThat(rest.getForEntity("/api/v1/applications/" + ApplicationSeeder.AMARA_STARTED_ID, String.class)
                .getStatusCode().value()).isEqualTo(401);
        ResponseEntity<String> other = rest.exchange("/api/v1/applications/" + ApplicationSeeder.BEN_STARTED_ID,
                HttpMethod.GET, new HttpEntity<>(auth.bearer(token)), String.class);
        assertThat(other.getStatusCode().value()).isEqualTo(403);
        ResponseEntity<String> missing = rest.exchange("/api/v1/applications/" + UUID.randomUUID(),
                HttpMethod.GET, new HttpEntity<>(auth.bearer(token)), String.class);
        assertThat(missing.getStatusCode().value()).isEqualTo(404);
    }

    @Test
    void invalidDetailsReturnProblemWithErrors() {
        String id = AuthTestSupport.json(create("CURRENT-STD", "k-" + UUID.randomUUID(), null).getBody())
                .get("applicationId").asText();
        Map<String, Object> bad = Map.of("givenName", "", "familyName", "X", "dateOfBirth", "2999-01-01",
                "addresses", List.of(), "declarations", List.of());
        ResponseEntity<String> r = details(id, bad);
        assertThat(r.getStatusCode().value()).isEqualTo(400);
        JsonNode p = AuthTestSupport.json(r.getBody());
        assertThat(p.get("code").asText()).isEqualTo("VALIDATION_FAILED");
        assertThat(p.get("errors").size()).isGreaterThanOrEqualTo(3);
    }

    @Test
    void eligibleCapturesThenResubmitConflicts() {
        String id = AuthTestSupport.json(create("SAVINGS-EASY", "k-" + UUID.randomUUID(), null).getBody())
                .get("applicationId").asText();
        ResponseEntity<String> ok = details(id, validDetails("1996-03-14", "YES"));
        assertThat(ok.getStatusCode().value()).isEqualTo(200);
        JsonNode body = AuthTestSupport.json(ok.getBody());
        assertThat(body.get("lifecycleState").asText()).isEqualTo("DETAILS_CAPTURED");
        assertThat(body.get("eligibility").get("isEligible").asBoolean()).isTrue();
        assertThat(body.get("eligibility").get("assessedAt").asText()).isNotBlank();
        assertThat(audits.findAll().stream().filter(a -> "DETAILS_SUBMITTED".equals(a.getAction())
                && id.equals(a.getEntityId()))).hasSize(1);
        assertThat(details(id, validDetails("1996-03-14", "YES")).getStatusCode().value()).isEqualTo(409);
    }

    @Test
    void ineligibleStaysStartedAndCanBeResubmitted() {
        String id = AuthTestSupport.json(create("CURRENT-STD", "k-" + UUID.randomUUID(), null).getBody())
                .get("applicationId").asText();
        JsonNode body = AuthTestSupport.json(details(id, validDetails("1996-03-14", "NO")).getBody());
        assertThat(body.get("lifecycleState").asText()).isEqualTo("STARTED");
        assertThat(body.get("eligibility").get("isEligible").asBoolean()).isFalse();
        JsonNode again = AuthTestSupport.json(details(id, validDetails("1996-03-14", "YES")).getBody());
        assertThat(again.get("lifecycleState").asText()).isEqualTo("DETAILS_CAPTURED");
    }
}
