package com.r2rfinance.onboarding;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.model.ScreeningType;
import com.r2rfinance.onboarding.repository.ApplicationEventRepository;
import com.r2rfinance.onboarding.repository.AuditLogRepository;
import com.r2rfinance.onboarding.repository.RiskAssessmentRepository;
import com.r2rfinance.onboarding.repository.ScreeningResultRepository;
import com.r2rfinance.onboarding.seed.IdentityScreeningSeeder;
import com.r2rfinance.onboarding.support.AuthTestSupport;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import com.r2rfinance.onboarding.support.FlowSupport;
import com.r2rfinance.onboarding.support.IntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.ResponseEntity;

@IntegrationTest
class ScreeningAcceptanceTest {

    @Autowired TestRestTemplate rest;
    @Autowired ApplicationEventRepository events;
    @Autowired AuditLogRepository audits;
    @Autowired ScreeningResultRepository screenings;
    @Autowired RiskAssessmentRepository risks;
    private FlowSupport amara;

    @BeforeEach
    void setUp() {
        amara = new FlowSupport(rest, Persona.APPLICANT_1);
    }

    private UUID passed() {
        UUID id = amara.detailsCaptured();
        amara.verify(id, "ok-" + id);
        return id;
    }

    private long completed(UUID id) {
        return events.findByApplicationIdOrderByIdAsc(id).stream()
                .filter(e -> e.getEventType() == ApplicationEventType.ScreeningCompleted).count();
    }

    @Test
    void cleanRunPersistsThreeResultsRiskRowEventAndAudit() {
        UUID id = passed();
        ResponseEntity<String> r = amara.screen(id, "run-" + id);
        assertThat(r.getStatusCode().value()).isEqualTo(200);
        JsonNode body = AuthTestSupport.json(r.getBody());
        assertThat(body.get("riskRating").asText()).isEqualTo("LOW");
        assertThat(body.get("riskScore").asInt()).isGreaterThanOrEqualTo(0);
        assertThat(body.get("requiresEDD").asBoolean()).isFalse();
        assertThat(body.get("riskAssessmentId").asText()).isNotBlank();
        assertThat(screenings.findByApplicationId(id)).extracting("screeningType")
                .containsExactlyInAnyOrder((Object[]) ScreeningType.values());
        assertThat(risks.findByApplicationId(id)).isPresent();
        assertThat(completed(id)).isEqualTo(1);
        assertThat(audits.findByApplicationIdOrderByIdAsc(id)).extracting("action").contains("SCREENING_COMPLETED");
        assertThat(amara.state(id)).isEqualTo("SCREENING");
    }

    @Test
    void pepMatchRequiresEddButStateStaysScreening() {
        UUID id = passed();
        JsonNode body = AuthTestSupport.json(amara.screen(id, "pep-" + id).getBody());
        assertThat(body.get("requiresEDD").asBoolean()).isTrue();
        assertThat(body.get("riskRating").asText()).isEqualTo("HIGH");
        assertThat(amara.state(id)).isEqualTo("SCREENING");
        assertThat(screenings.findByApplicationId(id)).anyMatch(s ->
                s.getScreeningType() == ScreeningType.PEP && s.getMatchOutcome().name().equals("MATCH"));
    }

    @Test
    void highRiskReferenceGivesHigh() {
        UUID id = passed();
        assertThat(AuthTestSupport.json(amara.screen(id, "highrisk-" + id).getBody()).get("riskRating").asText())
                .isEqualTo("HIGH");
    }

    @Test
    void secondRunIsConflictAndAddsNothing() {
        UUID id = passed();
        amara.screen(id, "run-1");
        assertThat(amara.screen(id, "run-2").getStatusCode().value()).isEqualTo(409);
        assertThat(screenings.findByApplicationId(id)).hasSize(3);
        assertThat(completed(id)).isEqualTo(1);
    }

    @Test
    void screeningBeforeIdentityPassIsConflict() {
        UUID id = amara.detailsCaptured();
        assertThat(amara.screen(id, "run-1").getStatusCode().value()).isEqualTo(409);
        amara.verify(id, "fail-" + id);
        assertThat(amara.screen(id, "run-1").getStatusCode().value()).isEqualTo(409);
        assertThat(screenings.findByApplicationId(id)).isEmpty();
    }

    @Test
    void adapterFailurePersistsNothing() {
        UUID id = passed();
        ResponseEntity<String> r = amara.screen(id, "error-" + id);
        assertThat(r.getStatusCode().value()).isEqualTo(502);
        assertThat(r.getBody()).doesNotContain("sandbox");
        assertThat(screenings.findByApplicationId(id)).isEmpty();
        assertThat(risks.findByApplicationId(id)).isEmpty();
        assertThat(completed(id)).isZero();
        assertThat(audits.findByApplicationIdOrderByIdAsc(id)).extracting("action").doesNotContain("SCREENING_COMPLETED");
        assertThat(amara.screen(id, "run-after").getStatusCode().value()).isEqualTo(200);
    }

    @Test
    void ownershipAndAuthentication() {
        UUID id = passed();
        FlowSupport ben = new FlowSupport(rest, Persona.APPLICANT_2);
        assertThat(ben.screen(id, "run-1").getStatusCode().value()).isEqualTo(403);
        assertThat(amara.postWithoutToken("/applications/" + id + "/screenings",
                java.util.Map.of("runReference", "x")).getStatusCode().value()).isEqualTo(401);
    }

    @Test
    void seededWelcomeBackApplicationAlreadyScreened() {
        UUID id = IdentityScreeningSeeder.AMARA_SCREENING_ID;
        assertThat(amara.state(id)).isEqualTo("SCREENING");
        assertThat(amara.screen(id, "run-1").getStatusCode().value()).isEqualTo(409);
    }
}
