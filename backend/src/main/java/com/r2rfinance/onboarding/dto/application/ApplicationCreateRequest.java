package com.r2rfinance.onboarding.dto.application;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ApplicationCreateRequest(@NotBlank @Size(max = 40) String productCode) { }
