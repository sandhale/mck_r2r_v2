package com.r2rfinance.onboarding.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.seed.ApplicationSeeder;
import com.r2rfinance.onboarding.seed.ProductSeeder;
import com.r2rfinance.onboarding.seed.SeedRunner;
import com.r2rfinance.onboarding.support.IntegrationTest;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class ApplicationRepositoryIntegrationTest {

    @Autowired ApplicationRepository applications;

    private UUID created;

    @AfterEach
    void cleanUp() {
        if (created != null) {
            applications.deleteById(created);
            created = null;
        }
    }

    @Test
    void findOwnedIsScopedToTheApplicant() {
        assertThat(applications.findOwned(ApplicationSeeder.AMARA_STARTED_ID, SeedRunner.APPLICANT_1_ID)).isPresent();
        assertThat(applications.findOwned(ApplicationSeeder.AMARA_STARTED_ID, SeedRunner.APPLICANT_2_ID)).isEmpty();
        assertThat(applications.findOwned(UUID.randomUUID(), SeedRunner.APPLICANT_1_ID)).isEmpty();
    }

    @Test
    void idempotencyKeyIsUniquePerApplicantOnly() {
        Application a = Application.start(UUID.randomUUID(), ProductSeeder.CURRENT, SeedRunner.APPLICANT_1_ID,
                "repo-test-key", Instant.now());
        applications.saveAndFlush(a);
        created = a.getId();
        Application dup = Application.start(UUID.randomUUID(), ProductSeeder.CURRENT, SeedRunner.APPLICANT_1_ID,
                "repo-test-key", Instant.now());
        assertThatThrownBy(() -> applications.saveAndFlush(dup)).isInstanceOf(org.springframework.dao.DataAccessException.class).hasMessageContaining("UNIQUE");
        Application other = Application.start(UUID.randomUUID(), ProductSeeder.CURRENT, SeedRunner.APPLICANT_2_ID,
                "repo-test-key", Instant.now());
        applications.saveAndFlush(other);
        assertThat(applications.findByApplicantIdAndIdempotencyKey(SeedRunner.APPLICANT_2_ID, "repo-test-key"))
                .isPresent();
        applications.deleteById(other.getId());
    }
}
