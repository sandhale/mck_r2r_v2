package com.r2rfinance.onboarding.seed;

import com.r2rfinance.onboarding.model.Address;
import com.r2rfinance.onboarding.model.Applicant;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.Declaration;
import com.r2rfinance.onboarding.model.EligibilityAssessment;
import com.r2rfinance.onboarding.repository.AddressRepository;
import com.r2rfinance.onboarding.repository.ApplicantRepository;
import com.r2rfinance.onboarding.repository.ApplicationRepository;
import com.r2rfinance.onboarding.repository.DeclarationRepository;
import com.r2rfinance.onboarding.repository.EligibilityAssessmentRepository;
import com.r2rfinance.onboarding.repository.UserRepository;
import com.r2rfinance.onboarding.service.ApplicantDetailsService;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Idempotent demo applications, keyed by fixed UUIDs. Runs after the users and products exist. */
@Component
@Order(ApplicationSeeder.ORDER)
@ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true")
public class ApplicationSeeder implements ApplicationRunner {

    public static final int ORDER = SeedRunner.ORDER + 20;
    /** Amara: STARTED current-account application. */
    public static final UUID AMARA_STARTED_ID = UUID.fromString("00000000-0000-4000-8000-0000000000a1");
    /** Amara: DETAILS_CAPTURED savings application. */
    public static final UUID AMARA_CAPTURED_ID = UUID.fromString("00000000-0000-4000-8000-0000000000a2");
    /** Ben: STARTED application (ownership tests). */
    public static final UUID BEN_STARTED_ID = UUID.fromString("00000000-0000-4000-8000-0000000000b1");

    private final ApplicationRepository applications;
    private final ApplicantRepository applicants;
    private final AddressRepository addresses;
    private final DeclarationRepository declarations;
    private final EligibilityAssessmentRepository assessments;
    private final UserRepository users;
    private final Clock clock;

    public ApplicationSeeder(ApplicationRepository applications, ApplicantRepository applicants,
                             AddressRepository addresses, DeclarationRepository declarations,
                             EligibilityAssessmentRepository assessments, UserRepository users, Clock clock) {
        this.applications = applications;
        this.applicants = applicants;
        this.addresses = addresses;
        this.declarations = declarations;
        this.assessments = assessments;
        this.users = users;
        this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        seed();
    }

    @Transactional
    public void seed() {
        var now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        int ret = ApplicantDetailsService.RETENTION_DAYS;
        if (!users.existsById(SeedRunner.APPLICANT_1_ID) || !users.existsById(SeedRunner.APPLICANT_2_ID)) {
            return;
        }
        if (!applications.existsById(AMARA_STARTED_ID)) {
            applications.save(Application.start(AMARA_STARTED_ID, ProductSeeder.CURRENT,
                    SeedRunner.APPLICANT_1_ID, "seed-amara-started", now));
        }
        if (!applications.existsById(BEN_STARTED_ID)) {
            applications.save(Application.start(BEN_STARTED_ID, ProductSeeder.CURRENT,
                    SeedRunner.APPLICANT_2_ID, "seed-ben-started", now));
        }
        if (!applications.existsById(AMARA_CAPTURED_ID)) {
            Application a = Application.start(AMARA_CAPTURED_ID, ProductSeeder.SAVINGS,
                    SeedRunner.APPLICANT_1_ID, "seed-amara-captured", now);
            a.captureDetails(now);
            applications.saveAndFlush(a);
            applicants.save(new Applicant(UUID.fromString("00000000-0000-4000-8000-0000000001a2"), AMARA_CAPTURED_ID,
                    "Amara", "Okafor", LocalDate.of(1996, 3, 14), now, ret));
            addresses.save(new Address(UUID.fromString("00000000-0000-4000-8000-0000000002a1"), AMARA_CAPTURED_ID,
                    "12 Marlow Court", "Station Road", "Leeds", "LS1 4AP", "GB", LocalDate.of(2023, 9, 1), null, ret));
            addresses.save(new Address(UUID.fromString("00000000-0000-4000-8000-0000000002a2"), AMARA_CAPTURED_ID,
                    "7 Hallam Street", null, "Sheffield", "S1 2BX", "GB", LocalDate.of(2019, 10, 1),
                    LocalDate.of(2023, 8, 31), ret));
            declarations.save(decl("0001", "declaration-tax-residency", "YES", now, ret));
            declarations.save(decl("0002", "declaration-own-account", "YES", now, ret));
            declarations.save(decl("0003", "declaration-accuracy", "CONFIRMED", now, ret));
            assessments.save(new EligibilityAssessment(UUID.fromString("00000000-0000-4000-8000-0000000004a2"),
                    AMARA_CAPTURED_ID, true, now, "2026.1"));
        }
    }

    private static Declaration decl(String n, String type, String value, java.time.Instant now, int ret) {
        return new Declaration(UUID.fromString("00000000-0000-4000-8000-00000000030" + n.substring(3)),
                AMARA_CAPTURED_ID, type, value, now, ret);
    }
}
