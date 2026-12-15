package com.r2rfinance.onboarding.event;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.function.Consumer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Delivers to subscribers in the same instance, only after the writing transaction has committed.
 * A failing subscriber is logged and never affects the committed change.
 */
@Component
public class InProcessEventBus implements EventBus {

    private static final Logger LOG = LoggerFactory.getLogger(InProcessEventBus.class);
    private final List<Consumer<DomainEvent>> subscribers = new CopyOnWriteArrayList<>();

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void onCommitted(DomainEvent event) {
        publish(event);
    }

    @Override
    public void publish(DomainEvent event) {
        for (Consumer<DomainEvent> s : subscribers) {
            try {
                s.accept(event);
            } catch (RuntimeException e) {
                LOG.warn("Event subscriber failed for event {} ({})", event.eventId(), event.type(), e);
            }
        }
    }

    @Override
    public void subscribe(Consumer<DomainEvent> subscriber) {
        subscribers.add(subscriber);
    }
}
