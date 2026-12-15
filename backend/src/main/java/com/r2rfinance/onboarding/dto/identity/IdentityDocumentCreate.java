package com.r2rfinance.onboarding.dto.identity;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** reference points to protected evidence storage; the document itself is never sent or stored here. */
public record IdentityDocumentCreate(@NotBlank @Size(max = 30) String documentType, @NotNull LocalDate expiryDate,
                                     @NotBlank @Size(max = 200) String reference) { }
