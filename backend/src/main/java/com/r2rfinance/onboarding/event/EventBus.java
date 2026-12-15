package com.r2rfinance.onboarding.event;

import java.util.function.Consumer;

/** Port for publishing committed events. Publishing never alters lifecycle state. */
public interface EventBus {

    void publish(DomainEvent event);

    void subscribe(Consumer<DomainEvent> subscriber);
}
