package com.r2rfinance.onboarding.journey;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.JsonNode;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.ApplicationEvent;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.model.AuditLog;
import com.r2rfinance.onboarding.model.LifecycleState;
import com.r2rfinance.onboarding.model.ScreeningType;
import com.r2rfinance.onboarding.repository.ApplicationEventRepository;
import com.r2rfinance.onboarding.repository.ApplicationRepository;
import com.r2rfinance.onboarding.repository.AuditLogRepository;
import com.r2rfinance.onboarding.repository.RiskAssessmentRepository;
import com.r2rfinance.onboarding.repository.ScreeningResultRepository;
import com.r2rfinance.onboarding.support.AuthTestSupport;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import com.r2rfinance.onboarding.support.FlowSupport;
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
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;

/** FR-001..FR-004 across features: one HTTP chain from create to ScreeningCompleted. */
@IntegrationTest
class OnboardingJourneyAcceptanceTest {

    @Autowired TestRestTemplate rest;
    @Autowired ApplicationEventRepository events;
    @Autowired AuditLogRepository audits;
    @Autowired ScreeningResultRepository screenings;
    @Autowired RiskAssessmentRepository risks;
    @Autowired ApplicationRepository applications;
    private FlowSupport amara;

    @BeforeEach
    void setUp() {
        amara = new FlowSupport(rest, Persona.APPLICANT_1);
    }

    private ResponseEntity<String> create(String key) {
        HttpHeaders h = amara.headers();
        h.set("Idempotency-Key", key);
        return rest.exchange("/api/v1/applications", HttpMethod.POST,
                new HttpEntity<>(Map.of("productCode", "CURRENT-STD"), h), String.class);
    }

    private List<ApplicationEventType> eventTypes(UUID id) {
        return events.findByApplicationIdOrderByIdAsc(id).stream().map(ApplicationEvent::getEventType).toList();
    }

    @Test
    void fullChainRecordsEventsAuditRowsScreeningAndRisk() {
        ResponseEntity<String> created = create("journey-" + UUID.randomUUID());
        assertThat(created.getStatusCode().value()).isEqualTo(201);
        JsonNode app = AuthTestSupport.json(created.getBody());
        assertThat(app.get("lifecycleState").asText()).isEqualTo("STARTED");
        UUID id = UUID.fromString(app.get("applicationId").asText());

        // details (FR-002)
        ResponseEntity<String> put = rest.exchange("/api/v1/applications/" + id + "/details", HttpMethod.PUT,
                new HttpEntity<>(Map.of("givenName", "Amara", "familyName", "Okafor", "dateOfBirth", "1990-01-01",
                        "addresses", List.of(Map.of("line1", "12 Marlow Court", "city", "Leeds", "postcode", "LS1 4AP",
                                "countryCode", "GB", "fromDate", "2023-09-01")),
                        "declarations", List.of(Map.of("declarationType", "declaration-own-account",
                                "declaredValue", "YES"))), amara.headers()), String.class);
        assertThat(put.getStatusCode().value()).isEqualTo(200);
        JsonNode details = AuthTestSupport.json(put.getBody());
        assertThat(details.get("lifecycleState").asText()).isEqualTo("DETAILS_CAPTURED");
        assertThat(details.get("eligibility").get("isEligible").asBoolean()).isTrue();
        assertThat(details.get("eligibility").get("assessedAt").asText()).isNotBlank();

        // identity (FR-003)
        ResponseEntity<String> verified = amara.verify(id, "ok-" + id);
        assertThat(verified.getStatusCode().value()).isEqualTo(200);
        JsonNode v = AuthTestSupport.json(verified.getBody());
        assertThat(v.get("verificationResult").asText()).isEqualTo("PASSED");
        assertThat(v.get("verifiedAt").asText()).isNotBlank();
        assertThat(amara.state(id)).isEqualTo("SCREENING");

        // screening (FR-004)
        ResponseEntity<String> screened = amara.screen(id, "run-" + id);
        assertThat(screened.getStatusCode().value()).isEqualTo(200);
        JsonNode risk = AuthTestSupport.json(screened.getBody());
        assertThat(risk.get("riskRating").asText()).isEqualTo("LOW");
        assertThat(risk.get("requiresEDD").asBoolean()).isFalse();
        assertThat(amara.state(id)).isEqualTo("SCREENING");

        assertThat(eventTypes(id)).containsExactly(ApplicationEventType.ApplicationStarted,
                ApplicationEventType.IdentityVerified, ApplicationEventType.ScreeningCompleted);
        assertThat(events.findByApplicationIdOrderByIdAsc(id)).allSatisfy(e ->
                assertThat(e.getCorrelationId()).isNotBlank());
        List<AuditLog> rows = audits.findByApplicationIdOrderByIdAsc(id);
        assertThat(rows).hasSizeGreaterThanOrEqualTo(4);
        assertThat(rows).allSatisfy(r -> assertThat(r.getCorrelationId()).isNotBlank());
        assertThat(screenings.findByApplicationId(id)).extracting("screeningType")
                .containsExactlyInAnyOrder((Object[]) ScreeningType.values());
        assertThat(risks.findByApplicationId(id)).isPresent();
    }

    @Test
    void pepMatchKeepsEddAndNeverLeavesScreening() {
        UUID id = amara.detailsCaptured();
        amara.verify(id, "ok-" + id);
        JsonNode risk = AuthTestSupport.json(amara.screen(id, "pep-" + id).getBody());
        assertThat(risk.get("requiresEDD").asBoolean()).isTrue();
        assertThat(risk.get("riskRating").asText()).isEqualTo("HIGH");

        Application stored = applications.findById(id).orElseThrow();
        assertThat(stored.getLifecycleState()).isEqualTo(LifecycleState.SCREENING);
        assertThat(LifecycleState.values()).extracting(Enum::name)
                .containsExactly("STARTED", "DETAILS_CAPTURED", "IDENTITY_PENDING", "SCREENING");
        assertThat(ApplicationEventType.values()).extracting(Enum::name)
                .noneMatch(n -> n.toLowerCase().contains("approv"));
        assertThat(amara.state(id)).isEqualTo("SCREENING");
    }

    @Test
    void createReplayWithSameKeyReturnsTheSameApplication() {
        String key = "replay-" + UUID.randomUUID();
        JsonNode first = AuthTestSupport.json(create(key).getBody());
        ResponseEntity<String> again = create(key);
        assertThat(again.getStatusCode().is2xxSuccessful()).isTrue();
        JsonNode second = AuthTestSupport.json(again.getBody());
        assertThat(second.get("applicationId").asText()).isEqualTo(first.get("applicationId").asText());
        UUID id = UUID.fromString(first.get("applicationId").asText());
        assertThat(eventTypes(id)).containsExactly(ApplicationEventType.ApplicationStarted);
    }

    @Test
    void staleVersionWriteIsRejectedByOptimisticLocking() {
        UUID id = UUID.fromString(AuthTestSupport.json(create("ver-" + UUID.randomUUID()).getBody())
                .get("applicationId").asText());
        Application stale = applications.findById(id).orElseThrow();
        amara.detailsCaptured(); // unrelated application: must not disturb this one
        // A concurrent writer moves the real row on (details are submitted through the API).
        ResponseEntity<String> put = rest.exchange("/api/v1/applications/" + id + "/details", HttpMethod.PUT,
                new HttpEntity<>(Map.of("givenName", "Amara", "familyName", "Okafor", "dateOfBirth", "1990-01-01",
                        "addresses", List.of(Map.of("line1", "1 High St", "city", "Leeds", "postcode", "LS1 4AP",
                                "countryCode", "GB", "fromDate", "2023-09-01")),
                        "declarations", List.of(Map.of("declarationType", "declaration-own-account",
                                "declaredValue", "YES"))), amara.headers()), String.class);
        assertThat(put.getStatusCode().value()).isEqualTo(200);
        stale.touch(java.time.Instant.now());
        assertThatThrownBy(() -> applications.saveAndFlush(stale))
                .isInstanceOf(ObjectOptimisticLockingFailureException.class);
    }

    @Test
    void inv01ScreeningNeedsAPassedIdentity() {
        UUID id = amara.detailsCaptured();
        assertThat(amara.screen(id, "run-1").getStatusCode().value()).isEqualTo(409);
        amara.verify(id, "fail-" + id);
        assertThat(amara.state(id)).isEqualTo("IDENTITY_PENDING");
        assertThat(amara.screen(id, "run-1").getStatusCode().value()).isEqualTo(409);
        assertThat(eventTypes(id)).containsExactly(ApplicationEventType.ApplicationStarted,
                ApplicationEventType.IdentityFailed);
        assertThat(screenings.findByApplicationId(id)).isEmpty();
        assertThat(risks.findByApplicationId(id)).isEmpty();
    }

    @Test
    void incompleteDetailsCannotReachIdentity() {
        UUID id = UUID.fromString(AuthTestSupport.json(create("inc-" + UUID.randomUUID()).getBody())
                .get("applicationId").asText());
        assertThat(amara.verify(id, "ok-" + id).getStatusCode().value()).isEqualTo(409);
        assertThat(amara.state(id)).isEqualTo("STARTED");
    }

    @Test
    void anotherApplicantGets403OnEveryEndpoint() {
        UUID id = amara.detailsCaptured();
        FlowSupport ben = new FlowSupport(rest, Persona.APPLICANT_2);
        assertThat(rest.exchange("/api/v1/applications/" + id, HttpMethod.GET, new HttpEntity<>(ben.headers()),
                String.class).getStatusCode().value()).isEqualTo(403);
        assertThat(ben.verify(id, "ok-" + id).getStatusCode().value()).isEqualTo(403);
        assertThat(ben.screen(id, "run-" + id).getStatusCode().value()).isEqualTo(403);
        assertThat(amara.state(id)).isEqualTo("DETAILS_CAPTURED");
    }
}
