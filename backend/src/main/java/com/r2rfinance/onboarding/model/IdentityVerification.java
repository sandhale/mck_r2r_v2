package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Normalised identity-provider outcome for one digital attempt. Starts PENDING; the outcome is recorded after the call. */
@Entity
@Table(name = "identity_verifications")
public class IdentityVerification {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Enumerated(EnumType.STRING)
    @Column(name = "result", nullable = false, length = 10)
    private VerificationResult result;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "digital_reference", nullable = false, length = 100)
    private String digitalReference;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "retention_days", nullable = false)
    private int retentionDays;

    protected IdentityVerification() {
    }

    public IdentityVerification(UUID id, UUID applicationId, VerificationResult result, Instant verifiedAt,
                                String digitalReference, Instant createdAt, int retentionDays) {
        this.id = id;
        this.applicationId = applicationId;
        this.result = result;
        this.verifiedAt = verifiedAt;
        this.digitalReference = digitalReference;
        this.createdAt = createdAt;
        this.retentionDays = retentionDays;
    }

    public static IdentityVerification pending(UUID id, UUID applicationId, String digitalReference, Instant now,
                                               int retentionDays) {
        return new IdentityVerification(id, applicationId, VerificationResult.PENDING, null, digitalReference, now,
                retentionDays);
    }

    /** Records the normalised provider outcome and the time it was recorded. */
    public void record(VerificationResult outcome, Instant now) {
        this.result = outcome;
        this.verifiedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public VerificationResult getResult() { return result; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public int getRetentionDays() { return retentionDays; }
}
