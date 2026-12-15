package com.r2rfinance.onboarding.exception;

public class BadRequestException extends ApiException {
    private static final long serialVersionUID = 1L;

    public BadRequestException(String code, String message) { super(400, code, message); }
}
