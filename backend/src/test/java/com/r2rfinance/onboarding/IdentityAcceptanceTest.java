package com.r2rfinance.onboarding;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.repository.ApplicationEventRepository;
import com.r2rfinance.onboarding.repository.AuditLogRepository;
import com.r2rfinance.onboarding.seed.IdentityScreeningSeeder;
import com.r2rfinance.onboarding.support.AuthTestSupport;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import com.r2rfinance.onboarding.support.FlowSupport;
import com.r2rfinance.onboarding.support.IntegrationTest;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.ResponseEntity;

@IntegrationTest
class IdentityAcceptanceTest {

    @Autowired TestRestTemplate rest;
    @Autowired ApplicationEventRepository events;
    @Autowired AuditLogRepository audits;
    private FlowSupport amara;

    @BeforeEach
    void setUp() {
        amara = new FlowSupport(rest, Persona.APPLICANT_1);
    }

    private long count(UUID id, ApplicationEventType type) {
        return events.findByApplicationIdOrderByIdAsc(id).stream().filter(e -> e.getEventType() == type).count();
    }

    private ResponseEntity<String> document(UUID id, String type, LocalDate expiry) {
        return amara.post("/applications/" + id + "/identity-documents",
                Map.of("documentType", type, "expiryDate", expiry.toString(), "reference", "vault://doc-" + id));
    }

    @Test
    void passedVerificationMovesToScreeningAndRecordsEvent() {
        UUID id = amara.detailsCaptured();
        ResponseEntity<String> r = amara.verify(id, "ok-" + id);
        assertThat(r.getStatusCode().value()).isEqualTo(200);
        JsonNode body = AuthTestSupport.json(r.getBody());
        assertThat(body.get("verificationResult").asText()).isEqualTo("PASSED");
        assertThat(body.get("verifiedAt").asText()).isNotBlank();
        assertThat(body.get("fallbackAvailable").asBoolean()).isFalse();
        assertThat(amara.state(id)).isEqualTo("SCREENING");
        assertThat(count(id, ApplicationEventType.IdentityVerified)).isEqualTo(1);
        assertThat(audits.findByApplicationIdOrderByIdAsc(id)).extracting("action")
                .contains("IDENTITY_VERIFICATION_REQUESTED", "IDENTITY_VERIFICATION_RECORDED");
    }

    @Test
    void failedVerificationHoldsPendingAndOffersFallbackThenDocumentNeverChangesState() {
        UUID id = amara.detailsCaptured();
        JsonNode body = AuthTestSupport.json(amara.verify(id, "fail-" + id).getBody());
        assertThat(body.get("verificationResult").asText()).isEqualTo("FAILED");
        assertThat(body.get("fallbackAvailable").asBoolean()).isTrue();
        assertThat(amara.state(id)).isEqualTo("IDENTITY_PENDING");
        assertThat(count(id, ApplicationEventType.IdentityFailed)).isEqualTo(1);

        ResponseEntity<String> doc = document(id, "PASSPORT", LocalDate.now().plusYears(3));
        assertThat(doc.getStatusCode().value()).isEqualTo(201);
        JsonNode d = AuthTestSupport.json(doc.getBody());
        assertThat(d.get("documentType").asText()).isEqualTo("PASSPORT");
        assertThat(d.has("reference")).isFalse();
        assertThat(amara.state(id)).isEqualTo("IDENTITY_PENDING");
        assertThat(count(id, ApplicationEventType.IdentityVerified)).isZero();
        assertThat(audits.findByApplicationIdOrderByIdAsc(id)).extracting("action").contains("IDENTITY_DOCUMENT_RECORDED");
    }

    @Test
    void pendingResultKeepsIdentityPending() {
        UUID id = amara.detailsCaptured();
        JsonNode body = AuthTestSupport.json(amara.verify(id, "pending-" + id).getBody());
        assertThat(body.get("verificationResult").asText()).isEqualTo("PENDING");
        assertThat(amara.state(id)).isEqualTo("IDENTITY_PENDING");
    }

    @Test
    void documentBeforeAFailureIsConflict() {
        UUID id = amara.detailsCaptured();
        assertThat(document(id, "PASSPORT", LocalDate.now().plusYears(1)).getStatusCode().value()).isEqualTo(409);
        amara.verify(id, "pending-" + id);
        assertThat(document(id, "PASSPORT", LocalDate.now().plusYears(1)).getStatusCode().value()).isEqualTo(409);
    }

    @Test
    void invalidDocumentTypeAndExpiredDocumentAreBadRequests() {
        UUID id = amara.detailsCaptured();
        amara.verify(id, "fail-" + id);
        ResponseEntity<String> type = document(id, "NATIONAL_ID", LocalDate.now().plusYears(1));
        assertThat(type.getStatusCode().value()).isEqualTo(400);
        assertThat(AuthTestSupport.json(type.getBody()).get("code").asText()).isEqualTo("INVALID_DOCUMENT_TYPE");
        assertThat(document(id, "PASSPORT", LocalDate.now().minusDays(1)).getStatusCode().value()).isEqualTo(400);
    }

    @Test
    void verificationWhenAlreadyInScreeningIsConflict() {
        UUID id = amara.detailsCaptured();
        amara.verify(id, "ok-" + id);
        assertThat(amara.verify(id, "ok-again").getStatusCode().value()).isEqualTo(409);
    }

    @Test
    void verificationBeforeDetailsAreCapturedIsConflict() {
        assertThat(amara.verify(com.r2rfinance.onboarding.seed.ApplicationSeeder.AMARA_STARTED_ID, "ok-x")
                .getStatusCode().value()).isEqualTo(409);
    }

    @Test
    void otherApplicantGets403AndUnauthenticatedGets401() {
        UUID id = amara.detailsCaptured();
        FlowSupport ben = new FlowSupport(rest, Persona.APPLICANT_2);
        assertThat(ben.verify(id, "ok-1").getStatusCode().value()).isEqualTo(403);
        assertThat(ben.post("/applications/" + id + "/identity-documents", Map.of("documentType", "PASSPORT",
                "expiryDate", LocalDate.now().plusYears(1).toString(), "reference", "x")).getStatusCode().value())
                .isEqualTo(403);
        assertThat(amara.state(id)).isEqualTo("DETAILS_CAPTURED");
        assertThat(amara.postWithoutToken("/applications/" + id + "/identity-verifications",
                Map.of("digitalReference", "ok")).getStatusCode().value()).isEqualTo(401);
        assertThat(amara.postWithoutToken("/applications/" + id + "/identity-documents", Map.of()).getStatusCode()
                .value()).isEqualTo(401);
    }

    @Test
    void providerOutageIsAGeneric502AndKeepsIdentityPending() {
        UUID id = amara.detailsCaptured();
        ResponseEntity<String> r = amara.verify(id, "error-" + id);
        assertThat(r.getStatusCode().value()).isEqualTo(502);
        assertThat(r.getBody()).doesNotContain("sandbox").doesNotContain("IllegalState");
        assertThat(amara.state(id)).isEqualTo("IDENTITY_PENDING");
        assertThat(count(id, ApplicationEventType.IdentityVerified)).isZero();
    }

    @Test
    void validationRejectsBlankReference() {
        UUID id = amara.detailsCaptured();
        assertThat(amara.post("/applications/" + id + "/identity-verifications", Map.of("digitalReference", ""))
                .getStatusCode().value()).isEqualTo(400);
    }

    @Test
    void seededIdentityPendingApplicationIsReadOnlyHere() {
        // Read-only: posting a document here would change the shared seed that other tests assert on.
        UUID id = IdentityScreeningSeeder.AMARA_IDENTITY_PENDING_ID;
        assertThat(amara.state(id)).isEqualTo("IDENTITY_PENDING");
    }

    @Test
    void applicationReadExposesLatestIdentityStateForAReload() {
        UUID fresh = amara.detailsCaptured();
        assertThat(amara.get("/applications/" + fresh).get("identity").isNull()).isTrue();

        amara.verify(fresh, "fail-" + fresh);
        JsonNode failed = amara.get("/applications/" + fresh).get("identity");
        assertThat(failed.get("verificationResult").asText()).isEqualTo("FAILED");
        assertThat(failed.get("fallbackAvailable").asBoolean()).isTrue();
        assertThat(failed.get("document").isNull()).isTrue();

        assertThat(document(fresh, "PASSPORT", LocalDate.now().plusYears(5)).getStatusCode().value()).isEqualTo(201);
        JsonNode sent = amara.get("/applications/" + fresh).get("identity");
        assertThat(sent.get("fallbackAvailable").asBoolean()).isFalse();
        assertThat(sent.get("document").get("documentType").asText()).isEqualTo("PASSPORT");
        assertThat(sent.get("document").has("reference")).isFalse();

        JsonNode seeded = amara.get("/applications/" + IdentityScreeningSeeder.AMARA_IDENTITY_PENDING_ID).get("identity");
        assertThat(seeded.get("verificationResult").asText()).isEqualTo("FAILED");
    }
}
