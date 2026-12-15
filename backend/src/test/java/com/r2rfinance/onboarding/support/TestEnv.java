package com.r2rfinance.onboarding.support;

import java.io.IOException;
import java.io.StringReader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Properties;

/** Reads backend/dev.env: the single source of the seed credentials used by tests, README and scripts. */
public final class TestEnv {

    private static final Properties DEV = load();

    private TestEnv() {
    }

    private static Properties load() {
        try {
            Properties p = new Properties();
            // Backslashes are not escapes in .env files; keep them literal.
            p.load(new StringReader(Files.readString(Path.of("dev.env")).replace("\\", "\\\\")));
            return p;
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read backend/dev.env (tests run from backend/)", e);
        }
    }

    public static String get(String key) {
        return DEV.getProperty(key);
    }

    public static Properties all() {
        return DEV;
    }
}
