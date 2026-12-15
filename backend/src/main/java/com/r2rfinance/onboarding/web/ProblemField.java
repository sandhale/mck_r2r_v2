package com.r2rfinance.onboarding.web;

/** One entry of the {@code errors[]} extension of a problem document. */
public record ProblemField(String field, String message) { }
