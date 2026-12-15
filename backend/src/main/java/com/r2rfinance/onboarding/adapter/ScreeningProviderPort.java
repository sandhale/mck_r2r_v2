package com.r2rfinance.onboarding.adapter;

import com.r2rfinance.onboarding.model.MatchOutcome;
import com.r2rfinance.onboarding.model.ScreeningType;
import java.util.Map;

/** Screening provider boundary. Synchronously returns the outcome for each screening type. */
public interface ScreeningProviderPort {

    Map<ScreeningType, MatchOutcome> screen(String runReference);
}
