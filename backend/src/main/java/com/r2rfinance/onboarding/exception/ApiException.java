package com.r2rfinance.onboarding.exception;

/** Base of all domain exceptions; carries the HTTP status number and a stable machine-readable code. */
public abstract class ApiException extends RuntimeException {
    private static final long serialVersionUID = 1L;


    private final int status;
    private final String code;

    protected ApiException(int status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public int getStatus() { return status; }
    public String getCode() { return code; }
}
