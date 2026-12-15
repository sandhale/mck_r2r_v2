package com.r2rfinance.onboarding.adapter;

import com.r2rfinance.onboarding.model.MatchOutcome;
import com.r2rfinance.onboarding.model.ScreeningType;
import java.util.EnumMap;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Local screening provider: pep- gives a PEP match, highrisk- an adverse-media match, error- an outage, else all clear. */
@Component
@ConditionalOnProperty(prefix = "app.adapters.sandbox", name = "enabled", havingValue = "true")
public class SandboxScreeningProviderAdapter implements ScreeningProviderPort {

    public static final String PEP_PREFIX = "pep-";
    public static final String HIGH_RISK_PREFIX = "highrisk-";
    public static final String ERROR_PREFIX = "error-";

    @Override
    public Map<ScreeningType, MatchOutcome> screen(String runReference) {
        if (runReference.startsWith(ERROR_PREFIX)) {
            throw new IllegalStateException("sandbox screening provider unavailable");
        }
        Map<ScreeningType, MatchOutcome> outcomes = new EnumMap<>(ScreeningType.class);
        for (ScreeningType type : ScreeningType.values()) {
            outcomes.put(type, MatchOutcome.CLEAR);
        }
        if (runReference.startsWith(PEP_PREFIX)) {
            outcomes.put(ScreeningType.PEP, MatchOutcome.MATCH);
        } else if (runReference.startsWith(HIGH_RISK_PREFIX)) {
            outcomes.put(ScreeningType.ADVERSE_MEDIA, MatchOutcome.MATCH);
        }
        return outcomes;
    }
}
