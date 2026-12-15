package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.model.Address;
import com.r2rfinance.onboarding.model.Applicant;
import com.r2rfinance.onboarding.model.AuditSeverity;
import com.r2rfinance.onboarding.repository.AddressRepository;
import com.r2rfinance.onboarding.repository.ApplicantRepository;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Right to erasure for applicant PII: blanks names and addresses, sets erased_at, keeps evidence rows. */
@Service
public class ApplicantAnonymisationService {

    private final ApplicantRepository applicants;
    private final AddressRepository addresses;
    private final AuditService audit;
    private final Clock clock;

    public ApplicantAnonymisationService(ApplicantRepository applicants, AddressRepository addresses,
                                         AuditService audit, Clock clock) {
        this.applicants = applicants;
        this.addresses = addresses;
        this.audit = audit;
        this.clock = clock;
    }

    /** @return number of applicant records erased */
    @Transactional
    public int anonymiseForUser(UUID userId, String actor) {
        int count = 0;
        for (Applicant a : applicants.findByOwner(userId)) {
            if (a.isErased()) {
                continue;
            }
            a.anonymize(clock.instant().truncatedTo(ChronoUnit.MILLIS));
            for (Address ad : addresses.findByApplicationIdOrderByFromDateDesc(a.getApplicationId())) {
                ad.anonymize();
            }
            audit.record(actor, "APPLICANT_ANONYMISED", "Applicant", a.getId().toString(), a.getApplicationId(),
                    AuditSeverity.INFO, Map.of());
            count++;
        }
        return count;
    }
}
