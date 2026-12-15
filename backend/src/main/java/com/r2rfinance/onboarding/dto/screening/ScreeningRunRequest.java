package com.r2rfinance.onboarding.dto.screening;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ScreeningRunRequest(
        @NotBlank @Size(max = 100) @Pattern(regexp = "[A-Za-z0-9._:-]*", message = "must use letters, digits . _ : -")
        String runReference) { }
