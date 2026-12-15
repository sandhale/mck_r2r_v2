package com.r2rfinance.onboarding.controller;

import com.r2rfinance.onboarding.dto.application.ApplicationCreateRequest;
import com.r2rfinance.onboarding.dto.application.ApplicationResponse;
import com.r2rfinance.onboarding.dto.application.CreatedApplication;
import com.r2rfinance.onboarding.dto.application.DetailsSubmission;
import com.r2rfinance.onboarding.security.CurrentUser;
import com.r2rfinance.onboarding.service.ApplicantDetailsService;
import com.r2rfinance.onboarding.service.ApplicationService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/applications")
@Validated
public class ApplicationController {

    private final ApplicationService applications;
    private final ApplicantDetailsService details;

    public ApplicationController(ApplicationService applications, ApplicantDetailsService details) {
        this.applications = applications;
        this.details = details;
    }

    @Operation(summary = "Start an application (idempotent per Idempotency-Key)")
    @PostMapping
    public ResponseEntity<ApplicationResponse> create(CurrentUser user,
            @RequestHeader("Idempotency-Key") @NotBlank @Size(max = 100) String idempotencyKey,
            @Valid @RequestBody ApplicationCreateRequest request) {
        CreatedApplication created = applications.create(user, request, idempotencyKey);
        return ResponseEntity.status(created.replayed() ? HttpStatus.OK : HttpStatus.CREATED)
                .body(created.application());
    }

    @Operation(summary = "Get an owned application")
    @GetMapping("/{applicationId}")
    public ApplicationResponse get(CurrentUser user, @PathVariable UUID applicationId) {
        return applications.get(user, applicationId);
    }

    @Operation(summary = "Submit personal details, address history and declarations")
    @PutMapping("/{applicationId}/details")
    public ApplicationResponse submitDetails(CurrentUser user, @PathVariable UUID applicationId,
            @Valid @RequestBody DetailsSubmission submission) {
        return details.submit(user, applicationId, submission);
    }
}
