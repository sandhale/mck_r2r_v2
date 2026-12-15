package com.r2rfinance.onboarding.dto.application;

/** Service result of create: {@code replayed} is true when an existing application was returned for the key. */
public record CreatedApplication(ApplicationResponse application, boolean replayed) { }
