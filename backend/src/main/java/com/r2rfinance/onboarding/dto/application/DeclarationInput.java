package com.r2rfinance.onboarding.dto.application;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DeclarationInput(@NotBlank @Size(max = 60) String declarationType,
                               @NotBlank @Size(max = 60) String declaredValue) { }
