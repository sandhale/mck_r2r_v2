package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.model.MatchOutcome;
import com.r2rfinance.onboarding.model.RiskRating;
import com.r2rfinance.onboarding.model.ScreeningType;
import java.util.Map;
import org.springframework.stereotype.Service;

/**
 * Combines screening outcomes, declarations and the product risk band into a rating, a score and the EDD indicator.
 * Pure calculation: it decides nothing about the application. A PEP match or HIGH rating sets requiresEdd only
 * (INV-02: there is no approval or referral transition).
 */
@Service
public class RiskAssessmentService {

    static final int HIGH_THRESHOLD = 60;
    static final int MEDIUM_THRESHOLD = 30;
    static final int MAX_SCORE = 100;
    static final String TAX_RESIDENCY = "declaration-tax-residency";

    public record Assessment(RiskRating rating, int score, boolean requiresEdd) { }

    public Assessment assess(Map<ScreeningType, MatchOutcome> outcomes, Map<String, String> declarations,
                             String productRiskBand) {
        int score = switch (productRiskBand == null ? "" : productRiskBand.toUpperCase()) {
            case "LOW" -> 10;
            case "HIGH" -> 50;
            default -> 30;
        };
        boolean sanctions = outcomes.get(ScreeningType.SANCTIONS) == MatchOutcome.MATCH;
        boolean pep = outcomes.get(ScreeningType.PEP) == MatchOutcome.MATCH;
        boolean media = outcomes.get(ScreeningType.ADVERSE_MEDIA) == MatchOutcome.MATCH;
        score += sanctions ? 80 : 0;
        score += pep ? 50 : 0;
        score += media ? 50 : 0;
        if ("NO".equalsIgnoreCase(declarations.get(TAX_RESIDENCY))) {
            score += 10;
        }
        score = Math.min(score, MAX_SCORE);
        RiskRating rating = sanctions || pep || score >= HIGH_THRESHOLD ? RiskRating.HIGH
                : score >= MEDIUM_THRESHOLD ? RiskRating.MEDIUM : RiskRating.LOW;
        return new Assessment(rating, score, pep || rating == RiskRating.HIGH);
    }
}
