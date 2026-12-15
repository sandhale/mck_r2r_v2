package com.r2rfinance.onboarding.controller;

import com.r2rfinance.onboarding.dto.identity.IdentityDocumentCreate;
import com.r2rfinance.onboarding.dto.identity.IdentityDocumentResponse;
import com.r2rfinance.onboarding.dto.identity.IdentityVerificationRequest;
import com.r2rfinance.onboarding.dto.identity.IdentityVerificationResponse;
import com.r2rfinance.onboarding.security.CurrentUser;
import com.r2rfinance.onboarding.service.IdentityDocumentService;
import com.r2rfinance.onboarding.service.IdentityService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/applications/{applicationId}")
public class IdentityController {

    private final IdentityService identity;
    private final IdentityDocumentService documents;

    public IdentityController(IdentityService identity, IdentityDocumentService documents) {
        this.identity = identity;
        this.documents = documents;
    }

    @Operation(summary = "Request a digital identity verification")
    @PostMapping("/identity-verifications")
    public IdentityVerificationResponse verify(CurrentUser user, @PathVariable UUID applicationId,
            @Valid @RequestBody IdentityVerificationRequest request) {
        return identity.verify(user, applicationId, request);
    }

    @Operation(summary = "Record fallback identity document metadata (after a failed digital result)")
    @PostMapping("/identity-documents")
    public ResponseEntity<IdentityDocumentResponse> recordDocument(CurrentUser user, @PathVariable UUID applicationId,
            @Valid @RequestBody IdentityDocumentCreate request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(documents.record(user, applicationId, request));
    }
}
