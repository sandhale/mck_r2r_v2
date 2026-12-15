package com.r2rfinance.onboarding.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** Personal data: email, display_name. Erasure is by anonymisation ({@link #anonymize}). */
@Entity
@Table(name = "users")
public class User {

    @Id
    private UUID id;

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    @Column(name = "display_name", nullable = false, length = 120)
    private String displayName;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Role role;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "retention_days", nullable = false)
    private int retentionDays;

    @Column(name = "erased_at")
    private Instant erasedAt;

    protected User() {
    }

    public User(UUID id, String email, String displayName, String passwordHash, Role role,
                Instant now, int retentionDays) {
        this.id = id;
        this.email = email;
        this.displayName = displayName;
        this.passwordHash = passwordHash;
        this.role = role;
        this.createdAt = now;
        this.updatedAt = now;
        this.retentionDays = retentionDays;
    }

    /** Right to erasure: removes personal data and makes the account unusable. */
    public void anonymize(Instant now) {
        this.email = "erased-" + id + "@erased.invalid";
        this.displayName = "Erased user";
        this.passwordHash = "!";
        this.erasedAt = now;
        this.updatedAt = now;
    }

    public boolean isErased() {
        return erasedAt != null;
    }

    public UUID getId() { return id; }
    public String getEmail() { return email; }
    public String getDisplayName() { return displayName; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public int getRetentionDays() { return retentionDays; }
    public Instant getErasedAt() { return erasedAt; }

    @Override
    public boolean equals(Object o) {
        return this == o || (o instanceof User u && Objects.equals(id, u.id));
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
