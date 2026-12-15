package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;

/** Personal data: names and date of birth. Erasure is by anonymisation. */
@Entity
@Table(name = "applicants")
public class Applicant {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false, unique = true)
    private UUID applicationId;

    @Column(name = "given_name", nullable = false, length = 100)
    private String givenName;

    @Column(name = "family_name", nullable = false, length = 100)
    private String familyName;

    @Column(name = "date_of_birth")
    private Instant dateOfBirth;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "retention_days", nullable = false)
    private int retentionDays;

    @Column(name = "erased_at")
    private Instant erasedAt;

    protected Applicant() {
    }

    public Applicant(UUID id, UUID applicationId, String givenName, String familyName, LocalDate dateOfBirth,
                     Instant now, int retentionDays) {
        this.id = id;
        this.applicationId = applicationId;
        this.givenName = givenName;
        this.familyName = familyName;
        this.dateOfBirth = dateOfBirth.atStartOfDay().toInstant(ZoneOffset.UTC);
        this.createdAt = now;
        this.updatedAt = now;
        this.retentionDays = retentionDays;
    }

    /** Right to erasure: blanks personal data but keeps the row as evidence. */
    public void anonymize(Instant now) {
        this.givenName = "ERASED";
        this.familyName = "ERASED";
        this.dateOfBirth = null;
        this.erasedAt = now;
        this.updatedAt = now;
    }

    public boolean isErased() { return erasedAt != null; }
    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public String getGivenName() { return givenName; }
    public String getFamilyName() { return familyName; }
    public LocalDate getDateOfBirth() {
        return dateOfBirth == null ? null : dateOfBirth.atZone(ZoneOffset.UTC).toLocalDate();
    }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public int getRetentionDays() { return retentionDays; }
    public Instant getErasedAt() { return erasedAt; }
}
