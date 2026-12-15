package com.r2rfinance.onboarding.event;

import com.r2rfinance.onboarding.model.ApplicationEventType;
import java.time.Instant;
import java.util.UUID;

/** A persisted application event as seen by publishers/subscribers. {@code eventId} is the dedup key. */
public record DomainEvent(long eventId, ApplicationEventType type, UUID applicationId, Instant occurredAt,
                          String correlationId, String actor) { }
