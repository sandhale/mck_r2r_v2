package com.r2rfinance.onboarding.journey;

import static org.assertj.core.api.Assertions.assertThat;

import com.r2rfinance.onboarding.model.Address;
import com.r2rfinance.onboarding.model.Applicant;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.repository.AddressRepository;
import com.r2rfinance.onboarding.repository.ApplicantRepository;
import com.r2rfinance.onboarding.repository.ApplicationEventRepository;
import com.r2rfinance.onboarding.repository.ApplicationRepository;
import com.r2rfinance.onboarding.repository.AuditLogRepository;
import com.r2rfinance.onboarding.repository.EligibilityAssessmentRepository;
import com.r2rfinance.onboarding.repository.RiskAssessmentRepository;
import com.r2rfinance.onboarding.repository.ScreeningResultRepository;
import com.r2rfinance.onboarding.service.ApplicantAnonymisationService;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import com.r2rfinance.onboarding.support.FlowSupport;
import com.r2rfinance.onboarding.support.IntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.web.client.TestRestTemplate;

/** GDPR: anonymising an applicant blanks the PII but keeps the evidence rows. */
@IntegrationTest
class ErasureAndRetentionTest {

    @Autowired TestRestTemplate rest;
    @Autowired ApplicantAnonymisationService anonymisation;
    @Autowired ApplicationRepository applications;
    @Autowired ApplicantRepository applicants;
    @Autowired AddressRepository addresses;
    @Autowired ApplicationEventRepository events;
    @Autowired AuditLogRepository audits;
    @Autowired EligibilityAssessmentRepository assessments;
    @Autowired ScreeningResultRepository screenings;
    @Autowired RiskAssessmentRepository risks;

    @Test
    void anonymiseBlanksPiiAndKeepsEvidence() {
        // Ben owns no journey-test data elsewhere, so erasing him cannot disturb other tests' applications.
        FlowSupport ben = new FlowSupport(rest, Persona.APPLICANT_2);
        UUID id = ben.detailsCaptured();
        ben.verify(id, "ok-" + id);
        ben.screen(id, "run-" + id);
        UUID owner = applications.findById(id).orElseThrow().getApplicantId();

        assertThat(applicants.findByApplicationId(id).orElseThrow().getRetentionDays()).isPositive();

        int erased = anonymisation.anonymiseForUser(owner, "test-erasure");
        assertThat(erased).isGreaterThanOrEqualTo(1);

        Applicant applicant = applicants.findByApplicationId(id).orElseThrow();
        assertThat(applicant.isErased()).isTrue();
        assertThat(applicant.getErasedAt()).isNotNull();
        assertThat(applicant.getGivenName()).isNotEqualTo("Amara");
        assertThat(applicant.getFamilyName()).isNotEqualTo("Okafor");
        assertThat(addresses.findByApplicationIdOrderByFromDateDesc(id)).isNotEmpty().allSatisfy(a -> {
            assertThat(a.getLine1()).isEqualTo("ERASED");
            assertThat(a.getPostcode()).isEqualTo("ERASED");
        });

        // Evidence survives.
        assertThat(applications.findById(id)).isPresent();
        assertThat(events.findByApplicationIdOrderByIdAsc(id)).extracting("eventType").containsExactly(
                ApplicationEventType.ApplicationStarted, ApplicationEventType.IdentityVerified,
                ApplicationEventType.ScreeningCompleted);
        assertThat(assessments.findFirstByApplicationIdOrderByAssessedAtDesc(id)).isPresent();
        assertThat(screenings.findByApplicationId(id)).hasSize(3);
        assertThat(risks.findByApplicationId(id)).isPresent();
        assertThat(audits.findByApplicationIdOrderByIdAsc(id)).extracting("action").contains("APPLICANT_ANONYMISED");

        // A second run is a no-op.
        assertThat(anonymisation.anonymiseForUser(owner, "test-erasure")).isZero();
        assertThat(addresses.findByApplicationIdOrderByFromDateDesc(id)).extracting(Address::getRetentionDays)
                .allMatch(d -> d > 0);
    }
}
