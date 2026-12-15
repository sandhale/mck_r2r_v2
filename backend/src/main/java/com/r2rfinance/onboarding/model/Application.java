package com.r2rfinance.onboarding.model;

import com.r2rfinance.onboarding.exception.ConflictException;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** The onboarding aggregate root. State changes go through the intention-revealing methods below. */
@Entity
@Table(name = "applications")
public class Application {

    @Id
    private UUID id;

    @Column(name = "product_code", nullable = false, length = 40)
    private String productCode;

    @Column(name = "applicant_id", nullable = false)
    private UUID applicantId;

    @Enumerated(EnumType.STRING)
    @Column(name = "lifecycle_state", nullable = false, length = 30)
    private LifecycleState lifecycleState;

    @Column(name = "idempotency_key", nullable = false, length = 100)
    private String idempotencyKey;

    @Version
    private Long version;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Application() {
    }

    public static Application start(UUID id, String productCode, UUID applicantId, String idempotencyKey, Instant now) {
        Application a = new Application();
        a.id = id;
        a.productCode = productCode;
        a.applicantId = applicantId;
        a.idempotencyKey = idempotencyKey;
        a.lifecycleState = LifecycleState.STARTED;
        a.createdAt = now;
        a.updatedAt = now;
        return a;
    }

    public boolean isStarted() {
        return lifecycleState == LifecycleState.STARTED;
    }

    /** Details may only be submitted while STARTED. */
    public void requireStarted() {
        if (!isStarted()) {
            throw new ConflictException("INVALID_STATE", "Details can only be submitted while the application is STARTED.");
        }
    }

    /** Records that details were submitted (bumps the version even when the outcome is ineligible). */
    public void touch(Instant now) {
        this.updatedAt = now;
    }

    /** STARTED to DETAILS_CAPTURED after a complete, eligible submission. */
    public void captureDetails(Instant now) {
        requireStarted();
        this.lifecycleState = LifecycleState.DETAILS_CAPTURED;
        this.updatedAt = now;
    }

    /** Digital identity attempt: DETAILS_CAPTURED moves to IDENTITY_PENDING; a retry while pending is allowed. */
    public void beginIdentity(Instant now) {
        if (lifecycleState == LifecycleState.DETAILS_CAPTURED) {
            this.lifecycleState = LifecycleState.IDENTITY_PENDING;
            this.updatedAt = now;
        } else if (lifecycleState != LifecycleState.IDENTITY_PENDING) {
            throw new ConflictException("INVALID_STATE",
                    "Identity verification needs details to be captured and not yet passed.");
        }
    }

    /** IDENTITY_PENDING to SCREENING after a passed identity result. */
    public void passIdentity(Instant now) {
        if (lifecycleState != LifecycleState.IDENTITY_PENDING) {
            throw new ConflictException("INVALID_STATE", "The application is not awaiting an identity result.");
        }
        this.lifecycleState = LifecycleState.SCREENING;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public String getProductCode() { return productCode; }
    public UUID getApplicantId() { return applicantId; }
    public LifecycleState getLifecycleState() { return lifecycleState; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public long getVersion() { return version == null ? 0L : version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    @Override
    public boolean equals(Object o) {
        return this == o || (o instanceof Application a && Objects.equals(id, a.id));
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
