package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.dto.application.AddressInput;
import com.r2rfinance.onboarding.dto.application.ApplicationResponse;
import com.r2rfinance.onboarding.dto.application.DeclarationInput;
import com.r2rfinance.onboarding.dto.application.DetailsSubmission;
import com.r2rfinance.onboarding.mapper.ApplicationMapper;
import com.r2rfinance.onboarding.model.Address;
import com.r2rfinance.onboarding.model.Applicant;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.AuditSeverity;
import com.r2rfinance.onboarding.model.Declaration;
import com.r2rfinance.onboarding.model.EligibilityAssessment;
import com.r2rfinance.onboarding.repository.AddressRepository;
import com.r2rfinance.onboarding.repository.ApplicantRepository;
import com.r2rfinance.onboarding.repository.ApplicationRepository;
import com.r2rfinance.onboarding.repository.DeclarationRepository;
import com.r2rfinance.onboarding.security.CurrentUser;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ApplicantDetailsService {

    public static final int RETENTION_DAYS = 2555;

    private final ApplicationService applicationService;
    private final ApplicationRepository applications;
    private final ApplicantRepository applicants;
    private final AddressRepository addresses;
    private final DeclarationRepository declarations;
    private final EligibilityService eligibility;
    private final ApplicationMapper mapper;
    private final AuditService audit;
    private final Clock clock;

    public ApplicantDetailsService(ApplicationService applicationService, ApplicationRepository applications,
                                   ApplicantRepository applicants, AddressRepository addresses,
                                   DeclarationRepository declarations, EligibilityService eligibility,
                                   ApplicationMapper mapper, AuditService audit, Clock clock) {
        this.applicationService = applicationService;
        this.applications = applications;
        this.applicants = applicants;
        this.addresses = addresses;
        this.declarations = declarations;
        this.eligibility = eligibility;
        this.mapper = mapper;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional
    public ApplicationResponse submit(CurrentUser user, UUID applicationId, DetailsSubmission details) {
        Application app = applicationService.requireOwned(user.id(), applicationId);
        app.requireStarted();
        Instant now = clock.instant().truncatedTo(ChronoUnit.MILLIS);

        applicants.deleteByApplicationId(applicationId);
        addresses.deleteByApplicationId(applicationId);
        declarations.deleteByApplicationId(applicationId);
        applicants.save(new Applicant(UUID.randomUUID(), applicationId, details.givenName(), details.familyName(),
                details.dateOfBirth(), now, RETENTION_DAYS));
        for (AddressInput a : details.addresses()) {
            addresses.save(new Address(UUID.randomUUID(), applicationId, a.line1(), a.line2(), a.city(),
                    a.postcode(), a.countryCode().toUpperCase(), a.fromDate(), a.toDate(), RETENTION_DAYS));
        }
        for (DeclarationInput d : details.declarations()) {
            declarations.save(new Declaration(UUID.randomUUID(), applicationId, d.declarationType(),
                    d.declaredValue(), now, RETENTION_DAYS));
        }

        EligibilityAssessment assessment = eligibility.assess(applicationId, app.getProductCode(), details);
        app.touch(now);
        if (assessment.isEligible()) {
            app.captureDetails(now);
        }
        Application saved = applications.saveAndFlush(app);
        audit.record(user.id().toString(), "DETAILS_SUBMITTED", "Application", applicationId.toString(), applicationId,
                AuditSeverity.INFO, Map.of("eligible", assessment.isEligible(), "rulesVersion",
                        assessment.getRulesVersion(), "lifecycleState", saved.getLifecycleState().name()));
        return mapper.toResponse(saved, assessment);
    }
}
