package com.r2rfinance.onboarding.controller;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.r2rfinance.onboarding.support.AuthTestSupport;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import com.r2rfinance.onboarding.support.IntegrationTest;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;

@IntegrationTest
class ProductControllerTest {

    @Autowired TestRestTemplate rest;

    @Test
    void listsActiveProductsAsBareArray() {
        AuthTestSupport auth = new AuthTestSupport(rest);
        ResponseEntity<String> r = rest.exchange("/api/v1/products", HttpMethod.GET,
                new HttpEntity<>(auth.bearer(auth.login(Persona.APPLICANT_1))), String.class);
        assertThat(r.getStatusCode().value()).isEqualTo(200);
        JsonNode body = AuthTestSupport.json(r.getBody());
        assertThat(body.isArray()).isTrue();
        Set<String> codes = new HashSet<>();
        body.forEach(n -> codes.add(n.get("productCode").asText()));
        assertThat(codes).contains("CURRENT-STD", "SAVINGS-EASY");
        assertThat(body.get(0).has("productType")).isTrue();
    }

    @Test
    void requiresAuthentication() {
        assertThat(rest.getForEntity("/api/v1/products", String.class).getStatusCode().value()).isEqualTo(401);
    }
}
