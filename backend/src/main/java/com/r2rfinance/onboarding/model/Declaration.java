package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "declarations")
public class Declaration {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Column(name = "declaration_type", nullable = false, length = 60)
    private String declarationType;

    @Column(name = "declared_value", nullable = false, length = 60)
    private String declaredValue;

    @Column(name = "declared_at", nullable = false)
    private Instant declaredAt;

    @Column(name = "retention_days", nullable = false)
    private int retentionDays;

    protected Declaration() {
    }

    public Declaration(UUID id, UUID applicationId, String declarationType, String declaredValue, Instant declaredAt,
                       int retentionDays) {
        this.id = id;
        this.applicationId = applicationId;
        this.declarationType = declarationType;
        this.declaredValue = declaredValue;
        this.declaredAt = declaredAt;
        this.retentionDays = retentionDays;
    }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public String getDeclarationType() { return declarationType; }
    public String getDeclaredValue() { return declaredValue; }
    public Instant getDeclaredAt() { return declaredAt; }
    public int getRetentionDays() { return retentionDays; }
}
