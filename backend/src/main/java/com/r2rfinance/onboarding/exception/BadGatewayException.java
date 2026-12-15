package com.r2rfinance.onboarding.exception;

/** A provider failed or timed out. The message never carries provider detail. */
public class BadGatewayException extends ApiException {
    private static final long serialVersionUID = 1L;

    public BadGatewayException(String code, String message) { super(502, code, message); }
}
