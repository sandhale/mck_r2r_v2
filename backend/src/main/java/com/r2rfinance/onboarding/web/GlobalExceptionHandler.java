package com.r2rfinance.onboarding.web;

import com.r2rfinance.onboarding.exception.ApiException;
import com.r2rfinance.onboarding.exception.RateLimitedException;
import jakarta.validation.ConstraintViolationException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** The only producer of error bodies: RFC 9457 application/problem+json with code, correlationId, errors[]. */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<ProblemField> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> new ProblemField(fe.getField(), fe.getDefaultMessage()))
                .toList();
        ProblemDetail pd = ex.getBody();
        pd.setDetail("Request validation failed.");
        Problems.enrich(pd, "VALIDATION_FAILED", errors);
        return super.handleExceptionInternal(ex, pd, headers, status, request);
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body, HttpHeaders headers,
            HttpStatusCode statusCode, WebRequest request) {
        ResponseEntity<Object> response = super.handleExceptionInternal(ex, body, headers, statusCode, request);
        if (response != null && response.getBody() instanceof ProblemDetail pd) {
            Problems.enrich(pd, Problems.defaultCode(pd.getStatus()), null);
        }
        return response;
    }

    @ExceptionHandler(ApiException.class)
    ResponseEntity<ProblemDetail> handleApi(ApiException ex) {
        ProblemDetail pd = Problems.of(ex.getStatus(), ex.getCode(), ex.getMessage(), List.of());
        ResponseEntity.BodyBuilder builder = ResponseEntity.status(ex.getStatus())
                .contentType(MediaType.APPLICATION_PROBLEM_JSON);
        if (ex instanceof RateLimitedException rl) {
            builder.header(HttpHeaders.RETRY_AFTER, Long.toString(rl.getRetryAfterSeconds()));
        }
        return builder.body(pd);
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ProblemDetail> handleAccessDenied(AccessDeniedException ex) {
        return problem(403, "FORBIDDEN", "You are not allowed to perform this action.");
    }

    @ExceptionHandler(ConstraintViolationException.class)
    ResponseEntity<ProblemDetail> handleConstraint(ConstraintViolationException ex) {
        List<ProblemField> errors = ex.getConstraintViolations().stream()
                .map(v -> new ProblemField(v.getPropertyPath().toString(), v.getMessage()))
                .toList();
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(Problems.of(400, "VALIDATION_FAILED", "Request validation failed.", errors));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ProblemDetail> handleIntegrity(DataIntegrityViolationException ex) {
        LOG.warn("Data integrity violation mapped to 409");
        return problem(409, "CONFLICT", "The change conflicts with existing data.");
    }

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    ResponseEntity<ProblemDetail> handleOptimisticLock(ObjectOptimisticLockingFailureException ex) {
        return problem(409, "CONCURRENT_MODIFICATION", "The resource was modified concurrently; reload and retry.");
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<ProblemDetail> handleUnexpected(Exception ex) {
        LOG.error("Unhandled exception [{}]", ex.getClass().getSimpleName(), ex);
        return problem(500, "INTERNAL_ERROR", "An unexpected error occurred.");
    }

    private ResponseEntity<ProblemDetail> problem(int status, String code, String detail) {
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(Problems.of(status, code, detail, List.of()));
    }
}
