package com.r2rfinance.onboarding.service;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/** Masks personal data before it reaches logs or audit metadata. */
public final class PiiMasker {

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+$");

    private PiiMasker() {
    }

    public static String maskEmail(String email) {
        if (email == null || email.isBlank()) {
            return "";
        }
        int at = email.indexOf('@');
        if (at <= 0) {
            return "***";
        }
        return email.charAt(0) + "***" + email.substring(at);
    }

    public static String maskName(String name) {
        return name == null || name.isBlank() ? "" : name.charAt(0) + "***";
    }

    public static Map<String, Object> sanitize(Map<String, ?> metadata) {
        Map<String, Object> out = new LinkedHashMap<>();
        if (metadata == null) {
            return out;
        }
        metadata.forEach((k, v) -> {
            String key = k.toLowerCase(Locale.ROOT);
            if (key.contains("password") || key.contains("token") || key.contains("secret") || key.contains("hash")) {
                out.put(k, "[REDACTED]");
            } else if (v instanceof String s && (key.contains("email") || EMAIL.matcher(s).matches())) {
                out.put(k, maskEmail(s));
            } else if (v instanceof String s && key.contains("name")) {
                out.put(k, maskName(s));
            } else {
                out.put(k, v);
            }
        });
        return out;
    }
}
