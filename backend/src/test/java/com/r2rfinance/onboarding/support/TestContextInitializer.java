package com.r2rfinance.onboarding.support;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import org.springframework.boot.test.util.TestPropertyValues;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;

/**
 * The one shared test configuration: dev.env values, a throwaway SQLite file under target/ built by Liquibase,
 * a test-only JWT secret. Applied before the context starts so a local backend/.env cannot leak in.
 */
public class TestContextInitializer
        implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    public static final String DB_FILE = "target/test-" + ProcessHandle.current().pid() + ".db";

    static {
        for (String suffix : new String[] {"", "-wal", "-shm"}) {
            try {
                Files.deleteIfExists(Path.of(DB_FILE + suffix));
            } catch (IOException ignored) {
                // a stale file is overwritten by Liquibase anyway
            }
        }
    }

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        List<String> pairs = new ArrayList<>();
        TestEnv.all().forEach((k, v) -> pairs.add(k + "=" + v));
        pairs.add("DATABASE_URL=jdbc:sqlite:" + DB_FILE + "?journal_mode=WAL&busy_timeout=5000&foreign_keys=on");
        pairs.add("JWT_SECRET_KEY=test-only-secret-key-0123456789-abcdefghij");
        pairs.add("APP_LOGIN_MAX_FAILURES=5");
        TestPropertyValues.of(pairs).applyTo(context);
    }
}
