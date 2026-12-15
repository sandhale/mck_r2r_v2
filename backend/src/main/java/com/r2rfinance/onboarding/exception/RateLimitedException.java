package com.r2rfinance.onboarding.exception;

public class RateLimitedException extends ApiException {
    private static final long serialVersionUID = 1L;


    private final long retryAfterSeconds;

    public RateLimitedException(String message, long retryAfterSeconds) {
        super(429, "RATE_LIMITED", message);
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public long getRetryAfterSeconds() { return retryAfterSeconds; }
}
