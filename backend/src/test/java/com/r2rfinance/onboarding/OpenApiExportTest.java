package com.r2rfinance.onboarding;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.r2rfinance.onboarding.support.IntegrationTest;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.ResponseEntity;

/** Exports the committed contract backend/openapi.json (the BFF's types are written against it). */
@IntegrationTest
class OpenApiExportTest {

    @Autowired TestRestTemplate rest;

    @Test
    void exportsOpenApiWithApiPrefix() throws Exception {
        ResponseEntity<String> r = rest.getForEntity("/v3/api-docs", String.class);
        assertThat(r.getStatusCode().value()).isEqualTo(200);
        ObjectMapper mapper = new ObjectMapper();
        ObjectNode doc = (ObjectNode) mapper.readTree(r.getBody());
        doc.remove("servers");
        assertThat(doc.get("paths").has("/api/v1/auth/login")).isTrue();
        assertThat(doc.get("paths").has("/api/v1/auth/logout")).isTrue();
        assertThat(doc.get("paths").has("/api/v1/auth/me")).isTrue();
        Files.writeString(Path.of("openapi.json"),
                mapper.writerWithDefaultPrettyPrinter().writeValueAsString(doc) + "\n");
    }
}
