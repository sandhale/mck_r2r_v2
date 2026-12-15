package com.r2rfinance.onboarding.model;

/** The only lifecycle events in the MVP scope (FR-001 to FR-004). */
public enum ApplicationEventType {
    ApplicationStarted,
    IdentityVerified,
    IdentityFailed,
    ScreeningCompleted
}
