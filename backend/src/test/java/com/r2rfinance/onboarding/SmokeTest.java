package com.r2rfinance.onboarding;

import static org.assertj.core.api.Assertions.assertThat;

import com.r2rfinance.onboarding.support.AuthTestSupport;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import com.r2rfinance.onboarding.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

@IntegrationTest
class SmokeTest {

    @Autowired TestRestTemplate rest;

    @Test
    void contextStartsAndSeededUserCanLogIn() {
        AuthTestSupport auth = new AuthTestSupport(rest);
        String token = auth.login(Persona.APPLICANT_1);
        assertThat(token).isNotBlank();

        ResponseEntity<String> me = rest.exchange("/api/v1/auth/me", HttpMethod.GET,
                new HttpEntity<>(auth.bearer(token)), String.class);
        assertThat(me.getStatusCode().value()).isEqualTo(200);
        assertThat(AuthTestSupport.json(me.getBody()).get("email").asText()).isEqualTo(Persona.APPLICANT_1.email());
    }

    @Test
    void readinessProbeIsUp() {
        ResponseEntity<String> r = rest.getForEntity("/actuator/health/readiness", String.class);
        assertThat(r.getStatusCode().value()).isEqualTo(200);
    }
}
