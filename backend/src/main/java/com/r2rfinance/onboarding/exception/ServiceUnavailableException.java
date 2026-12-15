package com.r2rfinance.onboarding.exception;

public class ServiceUnavailableException extends ApiException {
    private static final long serialVersionUID = 1L;

    public ServiceUnavailableException(String code, String message) { super(503, code, message); }
}
