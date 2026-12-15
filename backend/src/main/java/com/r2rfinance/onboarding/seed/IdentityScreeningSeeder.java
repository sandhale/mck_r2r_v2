package com.r2rfinance.onboarding.seed;

import com.r2rfinance.onboarding.model.Address;
import com.r2rfinance.onboarding.model.Applicant;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.model.Declaration;
import com.r2rfinance.onboarding.model.EligibilityAssessment;
import com.r2rfinance.onboarding.model.IdentityVerification;
import com.r2rfinance.onboarding.model.MatchOutcome;
import com.r2rfinance.onboarding.model.RiskAssessment;
import com.r2rfinance.onboarding.model.RiskRating;
import com.r2rfinance.onboarding.model.ScreeningResult;
import com.r2rfinance.onboarding.model.ScreeningType;
import com.r2rfinance.onboarding.model.VerificationResult;
import com.r2rfinance.onboarding.repository.AddressRepository;
import com.r2rfinance.onboarding.repository.ApplicantRepository;
import com.r2rfinance.onboarding.repository.ApplicationRepository;
import com.r2rfinance.onboarding.repository.DeclarationRepository;
import com.r2rfinance.onboarding.repository.EligibilityAssessmentRepository;
import com.r2rfinance.onboarding.repository.IdentityVerificationRepository;
import com.r2rfinance.onboarding.repository.RiskAssessmentRepository;
import com.r2rfinance.onboarding.repository.ScreeningResultRepository;
import com.r2rfinance.onboarding.repository.UserRepository;
import com.r2rfinance.onboarding.service.ApplicantDetailsService;
import com.r2rfinance.onboarding.service.ApplicationEventService;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Idempotent demo applications for the identity and welcome-back screens, keyed by fixed UUIDs. Amara gets an
 * IDENTITY_PENDING application with a FAILED digital result (fallback available, no document yet) and a SCREENING
 * application with a PASSED identity and a completed screening. Ben is left untouched.
 */
@Component
@Order(IdentityScreeningSeeder.ORDER)
@ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true")
public class IdentityScreeningSeeder implements ApplicationRunner {

    public static final int ORDER = ApplicationSeeder.ORDER + 10;
    /** Amara, IDENTITY_PENDING, current account, FAILED digital verification, no document yet. */
    public static final UUID AMARA_IDENTITY_PENDING_ID = UUID.fromString("00000000-0000-4000-8000-0000000000c1");
    /** Amara, SCREENING, savings account, PASSED identity and completed screening (risk LOW). */
    public static final UUID AMARA_SCREENING_ID = UUID.fromString("00000000-0000-4000-8000-0000000000c2");

    private final ApplicationRepository applications;
    private final ApplicantRepository applicants;
    private final AddressRepository addresses;
    private final DeclarationRepository declarations;
    private final EligibilityAssessmentRepository assessments;
    private final IdentityVerificationRepository verifications;
    private final ScreeningResultRepository screenings;
    private final RiskAssessmentRepository risks;
    private final UserRepository users;
    private final ApplicationEventService events;
    private final Clock clock;
    private final TransactionTemplate tx;

    public IdentityScreeningSeeder(ApplicationRepository applications, ApplicantRepository applicants,
                                   AddressRepository addresses, DeclarationRepository declarations,
                                   EligibilityAssessmentRepository assessments,
                                   IdentityVerificationRepository verifications, ScreeningResultRepository screenings,
                                   RiskAssessmentRepository risks, UserRepository users,
                                   ApplicationEventService events, Clock clock, PlatformTransactionManager txManager) {
        this.applications = applications;
        this.applicants = applicants;
        this.addresses = addresses;
        this.declarations = declarations;
        this.assessments = assessments;
        this.verifications = verifications;
        this.screenings = screenings;
        this.risks = risks;
        this.users = users;
        this.events = events;
        this.clock = clock;
        this.tx = new TransactionTemplate(txManager);
    }

    @Override
    public void run(ApplicationArguments args) {
        seed();
    }

    public void seed() {
        if (!users.existsById(SeedRunner.APPLICANT_1_ID)) {
            return;
        }
        tx.executeWithoutResult(status -> {
            seedIdentityPending();
            seedScreening();
        });
    }

    private void seedIdentityPending() {
        if (applications.existsById(AMARA_IDENTITY_PENDING_ID)) {
            return;
        }
        Instant now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        captured(AMARA_IDENTITY_PENDING_ID, ProductSeeder.CURRENT, "seed-amara-identity", "c1", now, false);
        verifications.save(new IdentityVerification(uuid("00000000-0000-4000-8000-0000000005c1"),
                AMARA_IDENTITY_PENDING_ID, VerificationResult.FAILED, now, "fail-seed-identity", now,
                ApplicantDetailsService.RETENTION_DAYS));
        events.record(ApplicationEventType.IdentityFailed, AMARA_IDENTITY_PENDING_ID,
                SeedRunner.APPLICANT_1_ID.toString(), Map.of("fallbackAvailable", true));
    }

    private void seedScreening() {
        if (applications.existsById(AMARA_SCREENING_ID)) {
            return;
        }
        Instant now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        int ret = ApplicantDetailsService.RETENTION_DAYS;
        captured(AMARA_SCREENING_ID, ProductSeeder.SAVINGS, "seed-amara-screening", "c2", now, true);
        verifications.save(new IdentityVerification(uuid("00000000-0000-4000-8000-0000000005c2"),
                AMARA_SCREENING_ID, VerificationResult.PASSED, now, "seed-identity", now, ret));
        String actor = SeedRunner.APPLICANT_1_ID.toString();
        events.record(ApplicationEventType.IdentityVerified, AMARA_SCREENING_ID, actor, Map.of());
        int n = 1;
        for (ScreeningType type : ScreeningType.values()) {
            screenings.save(new ScreeningResult(uuid("00000000-0000-4000-8000-0000000006c" + n++),
                    AMARA_SCREENING_ID, type, MatchOutcome.CLEAR, "seed-screening", now, ret));
        }
        risks.save(new RiskAssessment(uuid("00000000-0000-4000-8000-0000000007c2"), AMARA_SCREENING_ID,
                RiskRating.LOW, 10, false, "risk-1", now, ret));
        events.record(ApplicationEventType.ScreeningCompleted, AMARA_SCREENING_ID, actor,
                Map.of("riskRating", "LOW", "requiresEDD", false));
    }

    /** An Amara application with the same details as the WF2 seed, saved once in IDENTITY_PENDING or SCREENING. */
    private void captured(UUID id, String product, String key, String suffix, Instant now, boolean identityPassed) {
        int ret = ApplicantDetailsService.RETENTION_DAYS;
        Application a = Application.start(id, product, SeedRunner.APPLICANT_1_ID, key, now);
        a.captureDetails(now);
        a.beginIdentity(now);
        if (identityPassed) {
            a.passIdentity(now);
        }
        applications.saveAndFlush(a);
        applicants.save(new Applicant(uuid("00000000-0000-4000-8000-0000000001" + suffix), id, "Amara", "Okafor",
                LocalDate.of(1996, 3, 14), now, ret));
        addresses.save(new Address(uuid("00000000-0000-4000-8000-0000000002" + suffix), id, "12 Marlow Court",
                "Station Road", "Leeds", "LS1 4AP", "GB", LocalDate.of(2023, 9, 1), null, ret));
        addresses.save(new Address(uuid("00000000-0000-4000-8000-0000000003" + suffix), id, "7 Hallam Street", null,
                "Sheffield", "S1 2BX", "GB", LocalDate.of(2019, 10, 1), LocalDate.of(2023, 8, 31), ret));
        String[][] decls = {{"declaration-tax-residency", "YES"}, {"declaration-own-account", "YES"},
                {"declaration-accuracy", "CONFIRMED"}};
        for (int i = 0; i < decls.length; i++) {
            declarations.save(new Declaration(uuid("00000000-0000-4000-8000-0000000008" + i + suffix.substring(1)),
                    id, decls[i][0], decls[i][1], now, ret));
        }
        assessments.save(new EligibilityAssessment(uuid("00000000-0000-4000-8000-0000000004" + suffix), id, true, now,
                "2026.1"));
    }

    private static UUID uuid(String value) {
        return UUID.fromString(value);
    }
}
