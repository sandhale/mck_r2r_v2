package com.r2rfinance.onboarding.security;

import com.r2rfinance.onboarding.config.AppProperties;
import java.time.Clock;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/** In-process sliding-window limiter keyed on client IP + username. Single-instance only. */
@Component
public class LoginRateLimiter {

    private final Map<String, Deque<Long>> failures = new ConcurrentHashMap<>();
    private final Clock clock;
    private final int maxFailures;
    private final long windowMillis;

    public LoginRateLimiter(AppProperties props, Clock clock) {
        this.clock = clock;
        this.maxFailures = props.security().loginMaxFailures();
        this.windowMillis = props.security().loginWindowSeconds() * 1000L;
    }

    public static String key(String clientIp, String username) {
        return clientIp + "|" + (username == null ? "" : username.trim().toLowerCase(Locale.ROOT));
    }

    public boolean isBlocked(String key) {
        Deque<Long> q = failures.get(key);
        if (q == null) {
            return false;
        }
        synchronized (q) {
            prune(q);
            return q.size() >= maxFailures;
        }
    }

    public long retryAfterSeconds(String key) {
        Deque<Long> q = failures.get(key);
        if (q == null) {
            return 1;
        }
        synchronized (q) {
            prune(q);
            Long oldest = q.peekFirst();
            if (oldest == null) {
                return 1;
            }
            return Math.max(1, (oldest + windowMillis - clock.millis() + 999) / 1000);
        }
    }

    public void recordFailure(String key) {
        Deque<Long> q = failures.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            prune(q);
            q.addLast(clock.millis());
        }
    }

    public void reset(String key) {
        failures.remove(key);
    }

    /** Test hook: clears all process-wide state. */
    public void clear() {
        failures.clear();
    }

    private void prune(Deque<Long> q) {
        long cutoff = clock.millis() - windowMillis;
        while (!q.isEmpty() && q.peekFirst() < cutoff) {
            q.pollFirst();
        }
    }
}
