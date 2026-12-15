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

/**
 * Append-only event row, written in the business transaction and published after commit.
 * {@code applicationId} has no foreign key by design (see changeset 0005).
 */
@Entity
@Table(name = "application_events")
public class ApplicationEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false, length = 40)
    private ApplicationEventType eventType;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Column(name = "correlation_id", length = 64)
    private String correlationId;

    @Column(nullable = false, length = 254)
    private String actor;

    @Column(columnDefinition = "text")
    private String metadata;

    protected ApplicationEvent() {
    }

    public ApplicationEvent(ApplicationEventType eventType, UUID applicationId, Instant occurredAt,
                            String correlationId, String actor, String metadata) {
        this.eventType = eventType;
        this.applicationId = applicationId;
        this.occurredAt = occurredAt;
        this.correlationId = correlationId;
        this.actor = actor;
        this.metadata = metadata;
    }

    public Long getId() { return id; }
    public ApplicationEventType getEventType() { return eventType; }
    public Instant getOccurredAt() { return occurredAt; }
    public UUID getApplicationId() { return applicationId; }
    public String getCorrelationId() { return correlationId; }
    public String getActor() { return actor; }
    public String getMetadata() { return metadata; }

    @Override
    public boolean equals(Object o) {
        return this == o || (o instanceof ApplicationEvent e && id != null && Objects.equals(id, e.id));
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
