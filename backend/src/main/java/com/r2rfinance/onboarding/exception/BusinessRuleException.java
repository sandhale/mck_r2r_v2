package com.r2rfinance.onboarding.exception;

public class BusinessRuleException extends ApiException {
    private static final long serialVersionUID = 1L;

    public BusinessRuleException(String code, String message) { super(422, code, message); }
}
