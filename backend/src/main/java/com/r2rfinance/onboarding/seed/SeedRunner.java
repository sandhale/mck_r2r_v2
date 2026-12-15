package com.r2rfinance.onboarding.seed;

import com.r2rfinance.onboarding.config.AppProperties;
import com.r2rfinance.onboarding.model.PolicyKey;
import com.r2rfinance.onboarding.model.Role;
import com.r2rfinance.onboarding.model.User;
import com.r2rfinance.onboarding.repository.PolicyKeyRepository;
import com.r2rfinance.onboarding.repository.UserRepository;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Idempotent development seed (gated by app.seed.enabled): policy keys and the two applicant logins.
 * Credentials come from APP_SEED_EMAIL/PASSWORD(_2) (single source: backend/dev.env). Later tasks add
 * {@code seed/*Seeder} beans with a higher {@code @Order} value so they run after this one.
 */
@Component
@Order(SeedRunner.ORDER)
@ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true")
public class SeedRunner implements ApplicationRunner {

    public static final int ORDER = 100;
    public static final UUID APPLICANT_1_ID = UUID.fromString("00000000-0000-4000-8000-000000000001");
    public static final UUID APPLICANT_2_ID = UUID.fromString("00000000-0000-4000-8000-000000000002");
    public static final int USER_RETENTION_DAYS = 2555;

    private static final Logger LOG = LoggerFactory.getLogger(SeedRunner.class);

    private final AppProperties props;
    private final UserRepository users;
    private final PolicyKeyRepository policies;
    private final PasswordEncoder encoder;
    private final Clock clock;
    private final TransactionTemplate tx;

    public SeedRunner(AppProperties props, UserRepository users, PolicyKeyRepository policies,
                      PasswordEncoder encoder, Clock clock, PlatformTransactionManager txManager) {
        this.props = props;
        this.users = users;
        this.policies = policies;
        this.encoder = encoder;
        this.clock = clock;
        this.tx = new TransactionTemplate(txManager);
    }

    @Override
    public void run(ApplicationArguments args) {
        seed();
    }

    /** Safe to call repeatedly: every row is keyed by email / fixed UUID / policy key. */
    public void seed() {
        AppProperties.Seed s = props.seed();
        require(s.email(), "APP_SEED_EMAIL");
        require(s.password(), "APP_SEED_PASSWORD");
        require(s.email2(), "APP_SEED_EMAIL_2");
        require(s.password2(), "APP_SEED_PASSWORD_2");
        tx.executeWithoutResult(status -> {
            seedPolicies();
            seedUser(APPLICANT_1_ID, s.email(), "Amara Okafor", s.password());
            seedUser(APPLICANT_2_ID, s.email2(), "Ben Hughes", s.password2());
        });
        LOG.info("Seed complete (policy keys and applicant users present)");
    }

    private void seedPolicies() {
        Map<String, String> values = new LinkedHashMap<>();
        values.put("eligibility.rules.version", "2026.1");
        values.put("identity.document.types", "PASSPORT,DRIVING_LICENCE");
        values.put("screening.required.types", "SANCTIONS,PEP,ADVERSE_MEDIA");
        values.put("risk.rating.policy.version", "2026.1");
        values.put("auth.bcrypt.work.factor", "12");
        values.forEach((k, v) -> {
            if (!policies.existsById(k)) {
                policies.save(new PolicyKey(k, v));
            }
        });
    }

    private void seedUser(UUID id, String email, String displayName, String password) {
        if (users.findByEmailIgnoreCase(email).isPresent() || users.existsById(id)) {
            return;
        }
        users.save(new User(id, email, displayName, encoder.encode(password), Role.APPLICANT,
                clock.instant().truncatedTo(ChronoUnit.MILLIS), USER_RETENTION_DAYS));
    }

    private static void require(String value, String name) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("app.seed.enabled=true but " + name + " is not set (see backend/dev.env)");
        }
    }
}
