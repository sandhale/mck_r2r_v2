package com.r2rfinance.onboarding.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.r2rfinance.onboarding.model.MatchOutcome;
import com.r2rfinance.onboarding.model.RiskRating;
import com.r2rfinance.onboarding.model.ScreeningType;
import java.util.EnumMap;
import java.util.Map;
import org.junit.jupiter.api.Test;

class RiskAssessmentServiceTest {

    private final RiskAssessmentService service = new RiskAssessmentService();

    private static Map<ScreeningType, MatchOutcome> outcomes(MatchOutcome s, MatchOutcome p, MatchOutcome m) {
        Map<ScreeningType, MatchOutcome> map = new EnumMap<>(ScreeningType.class);
        map.put(ScreeningType.SANCTIONS, s);
        map.put(ScreeningType.PEP, p);
        map.put(ScreeningType.ADVERSE_MEDIA, m);
        return map;
    }

    @Test
    void allClearLowBandIsLowWithoutEdd() {
        var a = service.assess(outcomes(MatchOutcome.CLEAR, MatchOutcome.CLEAR, MatchOutcome.CLEAR), Map.of(), "LOW");
        assertThat(a.rating()).isEqualTo(RiskRating.LOW);
        assertThat(a.score()).isEqualTo(10);
        assertThat(a.requiresEdd()).isFalse();
    }

    @Test
    void pepMatchIsHighAndRequiresEdd() {
        var a = service.assess(outcomes(MatchOutcome.CLEAR, MatchOutcome.MATCH, MatchOutcome.CLEAR), Map.of(), "LOW");
        assertThat(a.rating()).isEqualTo(RiskRating.HIGH);
        assertThat(a.requiresEdd()).isTrue();
    }

    @Test
    void adverseMediaAloneReachesHighAndEdd() {
        var a = service.assess(outcomes(MatchOutcome.CLEAR, MatchOutcome.CLEAR, MatchOutcome.MATCH), Map.of(), "LOW");
        assertThat(a.rating()).isEqualTo(RiskRating.HIGH);
        assertThat(a.requiresEdd()).isTrue();
    }

    @Test
    void taxResidencyNoAndMediumBandGivesMedium() {
        var a = service.assess(outcomes(MatchOutcome.CLEAR, MatchOutcome.CLEAR, MatchOutcome.CLEAR),
                Map.of("declaration-tax-residency", "NO"), "MEDIUM");
        assertThat(a.rating()).isEqualTo(RiskRating.MEDIUM);
        assertThat(a.score()).isEqualTo(40);
        assertThat(a.requiresEdd()).isFalse();
    }

    @Test
    void scoreIsCappedAndNeverNegative() {
        var a = service.assess(outcomes(MatchOutcome.MATCH, MatchOutcome.MATCH, MatchOutcome.MATCH),
                Map.of("declaration-tax-residency", "NO"), "HIGH");
        assertThat(a.score()).isEqualTo(100);
        assertThat(a.rating()).isEqualTo(RiskRating.HIGH);
        assertThat(service.assess(outcomes(MatchOutcome.CLEAR, MatchOutcome.CLEAR, MatchOutcome.CLEAR), Map.of(), null)
                .score()).isGreaterThanOrEqualTo(0);
    }
}
