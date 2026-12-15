package com.r2rfinance.onboarding.exception;

public class UnauthorizedException extends ApiException {
    private static final long serialVersionUID = 1L;

    public UnauthorizedException(String code, String message) { super(401, code, message); }
}
