package com.r2rfinance.onboarding.dto.identity;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** digitalReference is an opaque adapter correlation value; no provider credential passes through the API. */
public record IdentityVerificationRequest(
        @NotBlank @Size(max = 100) @Pattern(regexp = "[A-Za-z0-9._:-]*", message = "must use letters, digits . _ : -")
        String digitalReference) { }
