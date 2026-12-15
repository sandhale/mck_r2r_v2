package com.r2rfinance.onboarding.seed;

import static org.assertj.core.api.Assertions.assertThat;

import com.r2rfinance.onboarding.repository.PolicyKeyRepository;
import com.r2rfinance.onboarding.repository.UserRepository;
import com.r2rfinance.onboarding.support.AuthTestSupport.Persona;
import com.r2rfinance.onboarding.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class SeedRunnerIntegrationTest {

    @Autowired SeedRunner seed;
    @Autowired UserRepository users;
    @Autowired PolicyKeyRepository policies;

    @Test
    void runningTheSeedAgainLeavesOneRowPerUserAndKey() {
        long usersBefore = users.count();
        long keysBefore = policies.count();
        seed.seed();
        seed.seed();
        assertThat(users.count()).isEqualTo(usersBefore);
        assertThat(policies.count()).isEqualTo(keysBefore);
        assertThat(users.findAll().stream().filter(u -> u.getEmail().equals(Persona.APPLICANT_1.email())).count())
                .isEqualTo(1);
        assertThat(users.findAll().stream().filter(u -> u.getEmail().equals(Persona.APPLICANT_2.email())).count())
                .isEqualTo(1);
        assertThat(policies.findAllById(java.util.List.of("eligibility.rules.version", "identity.document.types",
                "screening.required.types", "risk.rating.policy.version", "auth.bcrypt.work.factor"))).hasSize(5);
        assertThat(policies.findById("identity.document.types").orElseThrow().getValue())
                .isEqualTo("PASSPORT,DRIVING_LICENCE");
    }
}
