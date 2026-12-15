package com.r2rfinance.onboarding.web;

import java.util.List;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;

/** Builds RFC 9457 problem documents with the project's extensions: code, correlationId, errors[]. */
public final class Problems {

    public static final String CORRELATION_MDC_KEY = "correlationId";

    private Problems() {
    }

    public static ProblemDetail of(int status, String code, String detail, List<ProblemField> errors) {
        HttpStatus http = HttpStatus.valueOf(status);
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(http, detail);
        pd.setTitle(http.getReasonPhrase());
        enrich(pd, code, errors);
        return pd;
    }

    /** Adds the extensions to a problem that Spring itself built; never overwrites a code already set. */
    public static void enrich(ProblemDetail pd, String code, List<ProblemField> errors) {
        if (pd.getProperties() == null || !pd.getProperties().containsKey("code")) {
            pd.setProperty("code", code);
        }
        pd.setProperty("correlationId", MDC.get(CORRELATION_MDC_KEY));
        if (pd.getProperties() == null || !pd.getProperties().containsKey("errors") || errors != null) {
            pd.setProperty("errors", errors == null ? List.of() : errors);
        }
    }

    public static String defaultCode(int status) {
        return switch (status) {
            case 400 -> "BAD_REQUEST";
            case 401 -> "UNAUTHENTICATED";
            case 403 -> "FORBIDDEN";
            case 404 -> "NOT_FOUND";
            case 405 -> "METHOD_NOT_ALLOWED";
            case 409 -> "CONFLICT";
            case 415 -> "UNSUPPORTED_MEDIA_TYPE";
            case 429 -> "RATE_LIMITED";
            default -> status >= 500 ? "INTERNAL_ERROR" : "REQUEST_FAILED";
        };
    }
}
