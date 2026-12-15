package com.r2rfinance.onboarding.adapter;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;

/** Minimum-data eligibility check. Implementations must not receive names or addresses. */
public interface RulesEnginePort {

    /** @param declarations declarationType to declaredValue */
    record EligibilityRequest(String productCode, LocalDate dateOfBirth, Map<String, String> declarations,
                              LocalDate asOf) { }

    record EligibilityOutcome(boolean eligible, Instant assessedAt, String rulesVersion) { }

    EligibilityOutcome evaluate(EligibilityRequest request);
}
