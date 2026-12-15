package com.r2rfinance.onboarding.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.r2rfinance.onboarding.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;

/** HS256 JWT signing/parsing. The secret is JWT_SECRET_KEY from the environment and is validated at startup. */
@Component
public class JwtService {

    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64D = Base64.getUrlDecoder();
    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";
    private static final int MIN_SECRET_LENGTH = 32;

    private final byte[] secret;
    private final ObjectMapper mapper;

    public JwtService(AppProperties props, ObjectMapper mapper) {
        String configured = props.jwt().secret();
        if (configured == null || configured.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET_KEY is not set. Set it in the environment or backend/.env "
                            + "(start.sh generates one for local development).");
        }
        if (configured.length() < MIN_SECRET_LENGTH) {
            throw new IllegalStateException("JWT_SECRET_KEY must be at least " + MIN_SECRET_LENGTH + " characters.");
        }
        this.secret = configured.getBytes(StandardCharsets.UTF_8);
        this.mapper = mapper;
    }

    /** Parsed, signature-verified and unexpired claims. */
    public record Claims(UUID userId, UUID sessionId, Instant expiresAt) { }

    public String issue(UUID userId, UUID sessionId, Instant issuedAt, Instant expiresAt) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", userId.toString());
        payload.put("sid", sessionId.toString());
        payload.put("iat", issuedAt.getEpochSecond());
        payload.put("exp", expiresAt.getEpochSecond());
        try {
            String head = B64.encodeToString(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
            String body = B64.encodeToString(mapper.writeValueAsBytes(payload));
            return head + "." + body + "." + B64.encodeToString(sign(head + "." + body));
        } catch (java.io.IOException e) {
            throw new IllegalStateException("Cannot serialise JWT payload", e);
        }
    }

    public Optional<Claims> parse(String token, Instant now) {
        try {
            String[] parts = token.split("\\.", -1);
            if (parts.length != 3) {
                return Optional.empty();
            }
            Map<String, Object> header = mapper.readValue(B64D.decode(parts[0]), new TypeReference<>() { });
            if (!"HS256".equals(header.get("alg"))) {
                return Optional.empty();
            }
            byte[] expected = sign(parts[0] + "." + parts[1]);
            if (!MessageDigest.isEqual(expected, B64D.decode(parts[2]))) {
                return Optional.empty();
            }
            Map<String, Object> payload = mapper.readValue(B64D.decode(parts[1]), new TypeReference<>() { });
            if (!(payload.get("exp") instanceof Number exp)) {
                return Optional.empty();
            }
            Instant expiresAt = Instant.ofEpochSecond(exp.longValue());
            if (!expiresAt.isAfter(now)) {
                return Optional.empty();
            }
            return Optional.of(new Claims(UUID.fromString((String) payload.get("sub")),
                    UUID.fromString((String) payload.get("sid")), expiresAt));
        } catch (RuntimeException | java.io.IOException e) {
            return Optional.empty();
        }
    }

    private byte[] sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (java.security.GeneralSecurityException e) {
            throw new IllegalStateException("HmacSHA256 unavailable", e);
        }
    }
}
