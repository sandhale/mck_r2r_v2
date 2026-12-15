package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "screening_results")
public class ScreeningResult {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Enumerated(EnumType.STRING)
    @Column(name = "screening_type", nullable = false, length = 20)
    private ScreeningType screeningType;

    @Enumerated(EnumType.STRING)
    @Column(name = "match_outcome", nullable = false, length = 10)
    private MatchOutcome matchOutcome;

    @Column(name = "run_reference", nullable = false, length = 100)
    private String runReference;

    @Column(name = "screened_at", nullable = false)
    private Instant screenedAt;

    @Column(name = "retention_days", nullable = false)
    private int retentionDays;

    protected ScreeningResult() {
    }

    public ScreeningResult(UUID id, UUID applicationId, ScreeningType screeningType, MatchOutcome matchOutcome,
                           String runReference, Instant screenedAt, int retentionDays) {
        this.id = id;
        this.applicationId = applicationId;
        this.screeningType = screeningType;
        this.matchOutcome = matchOutcome;
        this.runReference = runReference;
        this.screenedAt = screenedAt;
        this.retentionDays = retentionDays;
    }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public ScreeningType getScreeningType() { return screeningType; }
    public MatchOutcome getMatchOutcome() { return matchOutcome; }
    public Instant getScreenedAt() { return screenedAt; }
    public int getRetentionDays() { return retentionDays; }
}
