package com.r2rfinance.onboarding.dto.application;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public record DetailsSubmission(
        @NotBlank @Size(max = 100) String givenName,
        @NotBlank @Size(max = 100) String familyName,
        @NotNull @Past LocalDate dateOfBirth,
        @NotEmpty @Size(max = 20) List<@Valid @NotNull AddressInput> addresses,
        @NotEmpty @Size(max = 20) List<@Valid @NotNull DeclarationInput> declarations) { }
