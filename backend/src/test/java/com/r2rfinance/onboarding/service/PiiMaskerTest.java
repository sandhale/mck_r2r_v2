package com.r2rfinance.onboarding.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;

class PiiMaskerTest {

    @Test
    void masksEmailsNamesAndSecrets() {
        Map<String, Object> out = PiiMasker.sanitize(Map.of("email", "amara@r2r.test", "fullName", "Amara",
                "password", "x", "note", "ok", "other", "ben@r2r.test"));
        assertThat(out.get("email")).isEqualTo("a***@r2r.test");
        assertThat(out.get("fullName")).isEqualTo("A***");
        assertThat(out.get("password")).isEqualTo("[REDACTED]");
        assertThat(out.get("note")).isEqualTo("ok");
        assertThat(out.get("other")).isEqualTo("b***@r2r.test");
    }
}
