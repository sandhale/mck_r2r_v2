package com.r2rfinance.onboarding.support;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/** Logs in through the REAL POST /api/v1/auth/login with the REAL seed credentials from dev.env. */
public final class AuthTestSupport {

    public enum Persona {
        APPLICANT_1("APP_SEED_EMAIL", "APP_SEED_PASSWORD"),
        APPLICANT_2("APP_SEED_EMAIL_2", "APP_SEED_PASSWORD_2");

        private final String emailKey;
        private final String passwordKey;

        Persona(String emailKey, String passwordKey) {
            this.emailKey = emailKey;
            this.passwordKey = passwordKey;
        }

        public String email() { return TestEnv.get(emailKey); }
        public String password() { return TestEnv.get(passwordKey); }
    }

    private static final ObjectMapper JSON = new ObjectMapper();
    private final TestRestTemplate rest;

    public AuthTestSupport(TestRestTemplate rest) {
        this.rest = rest;
    }

    public ResponseEntity<String> loginRaw(String email, String password, String clientIp) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (clientIp != null) {
            headers.set("X-Forwarded-For", clientIp);
        }
        return rest.postForEntity("/api/v1/auth/login",
                new HttpEntity<>(Map.of("email", email, "password", password), headers), String.class);
    }

    /** Returns the bearer token for a seeded persona. */
    public String login(Persona persona) {
        ResponseEntity<String> response = loginRaw(persona.email(), persona.password(), null);
        if (response.getStatusCode().value() != 200) {
            throw new IllegalStateException("Seed login failed with " + response.getStatusCode());
        }
        return json(response.getBody()).get("token").asText();
    }

    public HttpHeaders bearer(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        return headers;
    }

    public static JsonNode json(String body) {
        try {
            return JSON.readTree(body);
        } catch (java.io.IOException e) {
            throw new IllegalStateException("Not JSON: " + body, e);
        }
    }
}
