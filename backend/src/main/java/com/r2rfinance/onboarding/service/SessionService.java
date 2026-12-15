package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.config.AppProperties;
import com.r2rfinance.onboarding.model.Session;
import com.r2rfinance.onboarding.model.User;
import com.r2rfinance.onboarding.repository.SessionRepository;
import com.r2rfinance.onboarding.repository.UserRepository;
import com.r2rfinance.onboarding.security.CurrentUser;
import com.r2rfinance.onboarding.security.JwtService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Creates, validates, touches and revokes session rows. Only the SHA-256 of a token is stored. */
@Service
public class SessionService {

    static final Duration ACTIVITY_THROTTLE = Duration.ofMinutes(1);

    private final SessionRepository sessions;
    private final UserRepository users;
    private final JwtService jwt;
    private final Clock clock;
    private final Duration ttl;
    private final Duration inactivity;

    public SessionService(SessionRepository sessions, UserRepository users, JwtService jwt, Clock clock,
                          AppProperties props) {
        this.sessions = sessions;
        this.users = users;
        this.jwt = jwt;
        this.clock = clock;
        this.ttl = Duration.ofMinutes(props.jwt().ttlMinutes());
        this.inactivity = Duration.ofMinutes(props.jwt().inactivityMinutes());
    }

    /** A freshly issued bearer token and its absolute expiry. */
    public record IssuedToken(String token, Instant expiresAt) { }

    @Transactional
    public IssuedToken create(UUID userId) {
        Instant now = clock.instant().truncatedTo(ChronoUnit.MILLIS);
        Instant expires = now.plus(ttl);
        UUID sessionId = UUID.randomUUID();
        String token = jwt.issue(userId, sessionId, now, expires);
        sessions.save(new Session(sessionId, userId, hash(token), now, expires));
        return new IssuedToken(token, expires);
    }

    /** Valid signature AND live session row (not revoked, not expired, not idle too long) AND active user. */
    @Transactional
    public Optional<CurrentUser> authenticate(String token) {
        Instant now = clock.instant();
        return jwt.parse(token, now).flatMap(claims -> sessions.findByTokenHash(hash(token))
                .filter(s -> s.getId().equals(claims.sessionId()) && s.getUserId().equals(claims.userId()))
                .filter(s -> !s.isRevoked() && s.getExpiresAt().isAfter(now))
                .filter(s -> Duration.between(s.getLastActivityAt(), now).compareTo(inactivity) <= 0)
                .flatMap(s -> {
                    if (Duration.between(s.getLastActivityAt(), now).compareTo(ACTIVITY_THROTTLE) >= 0) {
                        s.touch(now.truncatedTo(ChronoUnit.MILLIS));
                    }
                    return users.findById(s.getUserId()).filter(u -> !u.isErased())
                            .map(u -> toCurrentUser(u, s.getId()));
                }));
    }

    @Transactional
    public void revoke(UUID sessionId) {
        sessions.findById(sessionId).ifPresent(s -> s.revoke(clock.instant().truncatedTo(ChronoUnit.MILLIS)));
    }

    private static CurrentUser toCurrentUser(User u, UUID sessionId) {
        return new CurrentUser(u.getId(), u.getEmail(), Set.of(u.getRole().name()), sessionId);
    }

    public static String hash(String token) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
