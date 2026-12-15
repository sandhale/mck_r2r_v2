package com.r2rfinance.onboarding;

import static org.assertj.core.api.Assertions.assertThat;

import com.r2rfinance.onboarding.model.User;
import com.r2rfinance.onboarding.repository.UserRepository;
import com.r2rfinance.onboarding.support.IntegrationTest;
import com.r2rfinance.onboarding.support.TestData;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

/** Catches a wrong column affinity or driver setting: UUID and Instant write, read back, compare, ORDER BY. */
@IntegrationTest
class InstantRoundTripIntegrationTest {

    @Autowired UserRepository users;

    private final String suffix = UUID.randomUUID().toString();

    @AfterEach
    void cleanUp() {
        users.findAll().stream().filter(u -> u.getEmail().endsWith(suffix + ".test")).forEach(users::delete);
    }

    @Test
    void uuidAndInstantRoundTripAndSort() {
        Instant t1 = Instant.parse("2020-01-01T10:00:00.123Z");
        Instant t2 = Instant.parse("2020-01-02T09:00:00Z");
        User later = TestData.user("b-" + suffix + ".test", t2);
        User earlier = TestData.user("a-" + suffix + ".test", t1);
        users.saveAndFlush(later);
        users.saveAndFlush(earlier);

        List<User> sorted = users.findAll(org.springframework.data.domain.Sort.by("createdAt")).stream()
                .filter(u -> u.getEmail().endsWith(suffix + ".test")).toList();

        assertThat(sorted).extracting(User::getId).containsExactly(earlier.getId(), later.getId());
        User read = users.findById(earlier.getId()).orElseThrow();
        assertThat(read.getCreatedAt()).isEqualTo(t1);
        assertThat(read.getId()).isEqualTo(earlier.getId());
    }
}
