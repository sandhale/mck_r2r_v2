package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.dto.auth.LoginRequest;
import com.r2rfinance.onboarding.dto.auth.LoginResponse;
import com.r2rfinance.onboarding.dto.auth.UserResponse;
import com.r2rfinance.onboarding.exception.RateLimitedException;
import com.r2rfinance.onboarding.exception.UnauthorizedException;
import com.r2rfinance.onboarding.mapper.UserMapper;
import com.r2rfinance.onboarding.model.AuditSeverity;
import com.r2rfinance.onboarding.model.User;
import com.r2rfinance.onboarding.repository.UserRepository;
import com.r2rfinance.onboarding.security.CurrentUser;
import com.r2rfinance.onboarding.security.LoginRateLimiter;
import java.util.Map;
import java.util.Optional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final SessionService sessions;
    private final AuditService audit;
    private final LoginRateLimiter limiter;
    private final UserMapper mapper;
    private final TransactionTemplate tx;
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder encoder, SessionService sessions, AuditService audit,
                       LoginRateLimiter limiter, UserMapper mapper, PlatformTransactionManager txManager) {
        this.users = users;
        this.encoder = encoder;
        this.sessions = sessions;
        this.audit = audit;
        this.limiter = limiter;
        this.mapper = mapper;
        this.tx = new TransactionTemplate(txManager);
        this.dummyHash = encoder.encode("not-a-real-password");
    }

    /**
     * Not itself transactional: failure audit rows must commit even though an exception is thrown to the caller,
     * so each audit write runs in its own transaction (there is no outer transaction).
     */
    public LoginResponse login(LoginRequest request, String clientIp) {
        String key = LoginRateLimiter.key(clientIp, request.email());
        if (limiter.isBlocked(key)) {
            audit.record("anonymous", "LOGIN_RATE_LIMITED", "User", null, null, AuditSeverity.WARN,
                    Map.of("email", request.email()));
            throw new RateLimitedException("Too many failed login attempts. Try again later.",
                    limiter.retryAfterSeconds(key));
        }
        Optional<User> found = users.findByEmailIgnoreCase(request.email().trim());
        boolean matches = encoder.matches(request.password(), found.map(User::getPasswordHash).orElse(dummyHash));
        if (found.isEmpty() || !matches || found.get().isErased()) {
            limiter.recordFailure(key);
            audit.record("anonymous", "LOGIN_FAILED", "User", null, null, AuditSeverity.WARN,
                    Map.of("email", request.email()));
            throw new UnauthorizedException("INVALID_CREDENTIALS", "Invalid email or password.");
        }
        User user = found.get();
        limiter.reset(key);
        return tx.execute(status -> {
            SessionService.IssuedToken issued = sessions.create(user.getId());
            audit.record(user.getId().toString(), "LOGIN_SUCCEEDED", "User", user.getId().toString(), null,
                    AuditSeverity.INFO, Map.of());
            return new LoginResponse(issued.token(), issued.expiresAt(), mapper.toResponse(user));
        });
    }

    @Transactional
    public void logout(CurrentUser current) {
        sessions.revoke(current.sessionId());
        audit.record(current.id().toString(), "LOGOUT", "User", current.id().toString(), null,
                AuditSeverity.INFO, Map.of());
    }

    @Transactional(readOnly = true)
    public UserResponse me(CurrentUser current) {
        return users.findById(current.id()).filter(u -> !u.isErased()).map(mapper::toResponse)
                .orElseThrow(() -> new UnauthorizedException("UNAUTHENTICATED", "Authentication is required."));
    }
}
