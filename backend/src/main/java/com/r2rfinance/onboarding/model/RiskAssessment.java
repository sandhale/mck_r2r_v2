package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Risk evidence. requiresEdd is a record only: nothing in the MVP approves, refers or declines from it. */
@Entity
@Table(name = "risk_assessments")
public class RiskAssessment {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Enumerated(EnumType.STRING)
    @Column(name = "rating", nullable = false, length = 10)
    private RiskRating rating;

    @Column(name = "risk_score", nullable = false)
    private int riskScore;

    @Column(name = "requires_edd", nullable = false)
    private boolean requiresEdd;

    @Column(name = "policy_version", nullable = false, length = 40)
    private String policyVersion;

    @Column(name = "assessed_at", nullable = false)
    private Instant assessedAt;

    @Column(name = "retention_days", nullable = false)
    private int retentionDays;

    protected RiskAssessment() {
    }

    public RiskAssessment(UUID id, UUID applicationId, RiskRating rating, int riskScore, boolean requiresEdd,
                          String policyVersion, Instant assessedAt, int retentionDays) {
        if (riskScore < 0) {
            throw new IllegalArgumentException("riskScore must be >= 0");
        }
        this.id = id;
        this.applicationId = applicationId;
        this.rating = rating;
        this.riskScore = riskScore;
        this.requiresEdd = requiresEdd;
        this.policyVersion = policyVersion;
        this.assessedAt = assessedAt;
        this.retentionDays = retentionDays;
    }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public RiskRating getRating() { return rating; }
    public int getRiskScore() { return riskScore; }
    public boolean isRequiresEdd() { return requiresEdd; }
    public String getPolicyVersion() { return policyVersion; }
    public Instant getAssessedAt() { return assessedAt; }
    public int getRetentionDays() { return retentionDays; }
}
