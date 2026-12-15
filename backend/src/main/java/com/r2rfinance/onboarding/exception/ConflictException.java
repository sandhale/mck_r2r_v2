package com.r2rfinance.onboarding.exception;

public class ConflictException extends ApiException {
    private static final long serialVersionUID = 1L;

    public ConflictException(String message) { super(409, "CONFLICT", message); }
    public ConflictException(String code, String message) { super(409, code, message); }
}
