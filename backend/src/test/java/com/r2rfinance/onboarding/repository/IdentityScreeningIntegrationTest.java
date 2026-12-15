package com.r2rfinance.onboarding.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.r2rfinance.onboarding.model.*;
import com.r2rfinance.onboarding.seed.IdentityScreeningSeeder;
import com.r2rfinance.onboarding.support.IntegrationTest;
import java.sql.Connection;
import java.sql.ResultSet;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;

@IntegrationTest
class IdentityScreeningIntegrationTest {

    @Autowired IdentityVerificationRepository verifications;
    @Autowired IdentityDocumentRepository documents;
    @Autowired ScreeningResultRepository screenings;
    @Autowired RiskAssessmentRepository risks;
    @Autowired ApplicationRepository applications;
    @Autowired DataSource dataSource;

    private static final Instant T = Instant.parse("2026-01-01T10:00:00.123Z");

    @Test
    void seededScreeningApplicationRoundTrips() {
        UUID id = IdentityScreeningSeeder.AMARA_SCREENING_ID;
        assertThat(applications.findById(id).orElseThrow().getLifecycleState()).isEqualTo(LifecycleState.SCREENING);
        assertThat(verifications.findFirstByApplicationIdOrderByCreatedAtDesc(id).orElseThrow().getResult())
                .isEqualTo(VerificationResult.PASSED);
        assertThat(screenings.findByApplicationId(id)).hasSize(3)
                .allMatch(r -> r.getMatchOutcome() == MatchOutcome.CLEAR && r.getScreenedAt() != null);
        RiskAssessment risk = risks.findByApplicationId(id).orElseThrow();
        assertThat(risk.getRating()).isEqualTo(RiskRating.LOW);
        assertThat(risk.isRequiresEdd()).isFalse();
    }

    @Test
    void seededIdentityPendingApplicationHasFailedVerificationAndNoDocument() {
        UUID id = IdentityScreeningSeeder.AMARA_IDENTITY_PENDING_ID;
        assertThat(applications.findById(id).orElseThrow().getLifecycleState())
                .isEqualTo(LifecycleState.IDENTITY_PENDING);
        assertThat(verifications.findFirstByApplicationIdOrderByCreatedAtDesc(id).orElseThrow().getResult())
                .isEqualTo(VerificationResult.FAILED);
        assertThat(documents.existsByApplicationId(id)).isFalse();
    }

    @Test
    void duplicateScreeningTypeIsRejectedByTheDatabase() {
        UUID id = IdentityScreeningSeeder.AMARA_SCREENING_ID;
        assertThatThrownBy(() -> screenings.saveAndFlush(new ScreeningResult(UUID.randomUUID(), id,
                ScreeningType.PEP, MatchOutcome.CLEAR, "dup", T, 1))).isInstanceOf(DataAccessException.class);
        assertThatThrownBy(() -> risks.saveAndFlush(new RiskAssessment(UUID.randomUUID(), id, RiskRating.LOW, 1, false,
                "v", T, 1))).isInstanceOf(DataAccessException.class);
    }

    @Test
    void foreignKeyIsEnforced() {
        assertThatThrownBy(() -> verifications.saveAndFlush(IdentityVerification.pending(UUID.randomUUID(),
                UUID.randomUUID(), "ref", T, 1))).isInstanceOf(DataAccessException.class);
    }

    @Test
    void negativeRiskScoreIsRejected() {
        assertThatThrownBy(() -> new RiskAssessment(UUID.randomUUID(), UUID.randomUUID(), RiskRating.LOW, -1, false,
                "v", T, 1)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void noReferralOrDecisionTableExistsAndEveryForeignKeyIsIndexed() throws Exception {
        List<String> tables = new ArrayList<>();
        try (Connection c = dataSource.getConnection();
             ResultSet rs = c.createStatement().executeQuery("select name from sqlite_master where type='table'")) {
            while (rs.next()) {
                tables.add(rs.getString(1).toLowerCase());
            }
        }
        assertThat(tables).contains("identity_verifications", "identity_documents", "screening_results",
                "risk_assessments");
        assertThat(tables).noneMatch(t -> t.contains("referral") || t.contains("decision") || t.contains("approval"));
        try (Connection c = dataSource.getConnection()) {
            for (String table : List.of("identity_verifications", "identity_documents", "screening_results",
                    "risk_assessments")) {
                List<String> indexed = new ArrayList<>();
                try (ResultSet idx = c.createStatement().executeQuery("pragma index_list('" + table + "')")) {
                    List<String> names = new ArrayList<>();
                    while (idx.next()) {
                        names.add(idx.getString("name"));
                    }
                    for (String n : names) {
                        try (ResultSet info = c.createStatement().executeQuery("pragma index_info('" + n + "')")) {
                            if (info.next()) {
                                indexed.add(info.getString("name"));
                            }
                        }
                    }
                }
                assertThat(indexed).contains("application_id");
            }
        }
    }
}
