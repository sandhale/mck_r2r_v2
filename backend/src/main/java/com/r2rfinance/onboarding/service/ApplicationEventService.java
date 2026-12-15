package com.r2rfinance.onboarding.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.r2rfinance.onboarding.event.DomainEvent;
import com.r2rfinance.onboarding.model.ApplicationEvent;
import com.r2rfinance.onboarding.model.ApplicationEventType;
import com.r2rfinance.onboarding.repository.ApplicationEventRepository;
import com.r2rfinance.onboarding.web.Problems;
import java.time.Clock;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.UUID;
import org.slf4j.MDC;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Persists an application_events row in the caller's business transaction (MANDATORY) and hands a
 * {@link DomainEvent} to Spring; {@code InProcessEventBus} forwards it to subscribers only AFTER_COMMIT.
 */
@Service
public class ApplicationEventService {

    private final ApplicationEventRepository repository;
    private final ApplicationEventPublisher publisher;
    private final ObjectMapper mapper;
    private final Clock clock;

    public ApplicationEventService(ApplicationEventRepository repository, ApplicationEventPublisher publisher,
                                   ObjectMapper mapper, Clock clock) {
        this.repository = repository;
        this.publisher = publisher;
        this.mapper = mapper;
        this.clock = clock;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public DomainEvent record(ApplicationEventType type, UUID applicationId, String actor, Map<String, ?> metadata) {
        String json = null;
        if (metadata != null && !metadata.isEmpty()) {
            try {
                json = mapper.writeValueAsString(PiiMasker.sanitize(metadata));
            } catch (JsonProcessingException e) {
                json = "{}";
            }
        }
        ApplicationEvent saved = repository.save(new ApplicationEvent(type, applicationId,
                clock.instant().truncatedTo(ChronoUnit.MILLIS), MDC.get(Problems.CORRELATION_MDC_KEY), actor, json));
        DomainEvent event = new DomainEvent(saved.getId(), saved.getEventType(), saved.getApplicationId(),
                saved.getOccurredAt(), saved.getCorrelationId(), saved.getActor());
        publisher.publishEvent(event);
        return event;
    }
}
