package com.r2rfinance.onboarding.exception;

public class NotFoundException extends ApiException {
    private static final long serialVersionUID = 1L;

    public NotFoundException(String message) { super(404, "NOT_FOUND", message); }
    public NotFoundException(String code, String message) { super(404, code, message); }
}
