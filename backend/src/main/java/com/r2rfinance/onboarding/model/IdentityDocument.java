package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.UUID;

/** Fallback document metadata. Holds a protected-storage reference only, never the document itself. */
@Entity
@Table(name = "identity_documents")
public class IdentityDocument {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Enumerated(EnumType.STRING)
    @Column(name = "document_type", nullable = false, length = 20)
    private DocumentType documentType;

    @Column(name = "expiry_date", nullable = false)
    private Instant expiryDate;

    @Column(name = "document_reference", nullable = false, length = 200)
    private String documentReference;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "retention_days", nullable = false)
    private int retentionDays;

    protected IdentityDocument() {
    }

    public IdentityDocument(UUID id, UUID applicationId, DocumentType documentType, LocalDate expiryDate,
                            String documentReference, Instant createdAt, int retentionDays) {
        this.id = id;
        this.applicationId = applicationId;
        this.documentType = documentType;
        this.expiryDate = expiryDate.atStartOfDay().toInstant(ZoneOffset.UTC);
        this.documentReference = documentReference;
        this.createdAt = createdAt;
        this.retentionDays = retentionDays;
    }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public DocumentType getDocumentType() { return documentType; }
    public LocalDate getExpiryDate() { return expiryDate.atZone(ZoneOffset.UTC).toLocalDate(); }
    public Instant getCreatedAt() { return createdAt; }
    public int getRetentionDays() { return retentionDays; }
}
