package com.r2rfinance.onboarding.dto.identity;

import java.time.LocalDate;
import java.util.UUID;

public record IdentityDocumentResponse(UUID documentId, String documentType, LocalDate expiryDate) { }
