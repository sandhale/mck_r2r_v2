package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "eligibility_assessments")
public class EligibilityAssessment {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Column(name = "is_eligible", nullable = false)
    private boolean eligible;

    @Column(name = "assessed_at", nullable = false)
    private Instant assessedAt;

    @Column(name = "rules_version", nullable = false, length = 40)
    private String rulesVersion;

    protected EligibilityAssessment() {
    }

    public EligibilityAssessment(UUID id, UUID applicationId, boolean eligible, Instant assessedAt,
                                 String rulesVersion) {
        this.id = id;
        this.applicationId = applicationId;
        this.eligible = eligible;
        this.assessedAt = assessedAt;
        this.rulesVersion = rulesVersion;
    }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public boolean isEligible() { return eligible; }
    public Instant getAssessedAt() { return assessedAt; }
    public String getRulesVersion() { return rulesVersion; }
}
