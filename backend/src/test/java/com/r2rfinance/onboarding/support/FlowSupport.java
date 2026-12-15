package com.r2rfinance.onboarding.support;

import com.fasterxml.jackson.databind.JsonNode;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/** HTTP helpers that drive an applicant through the real endpoints, so each test owns a fresh application. */
public final class FlowSupport {

    private final TestRestTemplate rest;
    private final AuthTestSupport auth;
    private final String token;

    public FlowSupport(TestRestTemplate rest, Persona persona) {
        this.rest = rest;
        this.auth = new AuthTestSupport(rest);
        this.token = auth.login(persona);
    }

    public HttpHeaders headers() {
        HttpHeaders h = auth.bearer(token);
        h.setContentType(MediaType.APPLICATION_JSON);
        return h;
    }

    public ResponseEntity<String> post(String path, Object body) {
        return rest.exchange("/api/v1" + path, HttpMethod.POST, new HttpEntity<>(body, headers()), String.class);
    }

    public ResponseEntity<String> postWithoutToken(String path, Object body) {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        return rest.exchange("/api/v1" + path, HttpMethod.POST, new HttpEntity<>(body, h), String.class);
    }

    public JsonNode get(String path) {
        return AuthTestSupport.json(rest.exchange("/api/v1" + path, HttpMethod.GET, new HttpEntity<>(headers()),
                String.class).getBody());
    }

    /** Creates an application and submits eligible details: the result is in DETAILS_CAPTURED. */
    public UUID detailsCaptured() {
        HttpHeaders h = headers();
        h.set("Idempotency-Key", "flow-" + UUID.randomUUID());
        ResponseEntity<String> created = rest.exchange("/api/v1/applications", HttpMethod.POST,
                new HttpEntity<>(Map.of("productCode", "CURRENT-STD"), h), String.class);
        String id = AuthTestSupport.json(created.getBody()).get("applicationId").asText();
        Map<String, Object> body = Map.of("givenName", "Amara", "familyName", "Okafor", "dateOfBirth", "1990-01-01",
                "addresses", List.of(Map.of("line1", "12 Marlow Court", "city", "Leeds", "postcode", "LS1 4AP",
                        "countryCode", "GB", "fromDate", "2023-09-01")),
                "declarations", List.of(Map.of("declarationType", "declaration-own-account", "declaredValue", "YES")));
        rest.exchange("/api/v1/applications/" + id + "/details", HttpMethod.PUT, new HttpEntity<>(body, headers()),
                String.class);
        return UUID.fromString(id);
    }

    public ResponseEntity<String> verify(UUID id, String reference) {
        return post("/applications/" + id + "/identity-verifications", Map.of("digitalReference", reference));
    }

    public ResponseEntity<String> screen(UUID id, String reference) {
        return post("/applications/" + id + "/screenings", Map.of("runReference", reference));
    }

    public String state(UUID id) {
        return get("/applications/" + id).get("lifecycleState").asText();
    }
}
