package com.r2rfinance.onboarding.adapter;

import java.time.Clock;
import java.time.Period;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Local rules engine: ineligible when under 18 or when declaration-own-account is NO. */
@Component
@ConditionalOnProperty(prefix = "app.adapters.sandbox", name = "enabled", havingValue = "true")
public class SandboxRulesEngineAdapter implements RulesEnginePort {

    public static final String OWN_ACCOUNT = "declaration-own-account";
    public static final String VERSION = "sandbox-1";
    public static final int MIN_AGE = 18;

    private final Clock clock;

    public SandboxRulesEngineAdapter(Clock clock) {
        this.clock = clock;
    }

    @Override
    public EligibilityOutcome evaluate(EligibilityRequest request) {
        int age = Period.between(request.dateOfBirth(), request.asOf()).getYears();
        boolean ownAccountNo = "NO".equalsIgnoreCase(request.declarations().get(OWN_ACCOUNT));
        return new EligibilityOutcome(age >= MIN_AGE && !ownAccountNo, clock.instant(), VERSION);
    }
}
