package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** Append-only audit trail. Metadata is already PII-masked by AuditService. */
@Entity
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "application_id")
    private UUID applicationId;

    @Column(nullable = false, length = 254)
    private String actor;

    @Column(nullable = false, length = 100)
    private String action;

    @Column(name = "entity_type", nullable = false, length = 100)
    private String entityType;

    @Column(name = "entity_id", length = 100)
    private String entityId;

    @Column(name = "correlation_id", length = 64)
    private String correlationId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private AuditSeverity severity;

    @Column(columnDefinition = "text")
    private String metadata;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    @Column(name = "retention_days", nullable = false)
    private int retentionDays;

    protected AuditLog() {
    }

    public AuditLog(UUID applicationId, String actor, String action, String entityType, String entityId,
                    String correlationId, AuditSeverity severity, String metadata, Instant occurredAt,
                    int retentionDays) {
        this.applicationId = applicationId;
        this.actor = actor;
        this.action = action;
        this.entityType = entityType;
        this.entityId = entityId;
        this.correlationId = correlationId;
        this.severity = severity;
        this.metadata = metadata;
        this.occurredAt = occurredAt;
        this.retentionDays = retentionDays;
    }

    public Long getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public String getActor() { return actor; }
    public String getAction() { return action; }
    public String getEntityType() { return entityType; }
    public String getEntityId() { return entityId; }
    public String getCorrelationId() { return correlationId; }
    public AuditSeverity getSeverity() { return severity; }
    public String getMetadata() { return metadata; }
    public Instant getOccurredAt() { return occurredAt; }
    public int getRetentionDays() { return retentionDays; }

    @Override
    public boolean equals(Object o) {
        return this == o || (o instanceof AuditLog a && id != null && Objects.equals(id, a.id));
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
