package com.r2rfinance.onboarding.adapter;

import static org.assertj.core.api.Assertions.assertThat;

import com.r2rfinance.onboarding.model.MatchOutcome;
import com.r2rfinance.onboarding.model.ScreeningType;
import com.r2rfinance.onboarding.model.VerificationResult;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;

/** Whatever the reference, adapters return only the normalised outcomes the ports allow. */
class AdapterContractTest {

    private static final String[] REFS = {"ok-1", "fail-1", "pending-1", "pep-1", "highrisk-1", "", "FAIL-1", "x",
            "fail", "random-uuid-123"};

    @Test
    void identityAdapterReturnsOnlyThreeOutcomes() {
        SandboxIdentityProviderAdapter adapter = new SandboxIdentityProviderAdapter();
        for (String ref : REFS) {
            assertThat(adapter.verify(ref)).isIn((Object[]) VerificationResult.values());
        }
        assertThat(adapter.verify("fail-1")).isEqualTo(VerificationResult.FAILED);
        assertThat(adapter.verify("pending-1")).isEqualTo(VerificationResult.PENDING);
        assertThat(adapter.verify("anything")).isEqualTo(VerificationResult.PASSED);
        assertThat(VerificationResult.values()).hasSize(3);
    }

    @Test
    void screeningAdapterAlwaysAnswersAllThreeTypes() {
        SandboxScreeningProviderAdapter adapter = new SandboxScreeningProviderAdapter();
        for (String ref : REFS) {
            Map<ScreeningType, MatchOutcome> out = adapter.screen(ref);
            assertThat(out.keySet()).isEqualTo(Set.of(ScreeningType.values()));
            assertThat(out.values()).doesNotContainNull();
        }
        assertThat(adapter.screen("pep-1").get(ScreeningType.PEP)).isEqualTo(MatchOutcome.MATCH);
        assertThat(adapter.screen("pep-1").get(ScreeningType.SANCTIONS)).isEqualTo(MatchOutcome.CLEAR);
        assertThat(adapter.screen("highrisk-1").get(ScreeningType.ADVERSE_MEDIA)).isEqualTo(MatchOutcome.MATCH);
        assertThat(adapter.screen("clean").values()).containsOnly(MatchOutcome.CLEAR);
    }
}
