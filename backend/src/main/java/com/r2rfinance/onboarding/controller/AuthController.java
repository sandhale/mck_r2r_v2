package com.r2rfinance.onboarding.controller;

import com.r2rfinance.onboarding.dto.auth.LoginRequest;
import com.r2rfinance.onboarding.dto.auth.LoginResponse;
import com.r2rfinance.onboarding.dto.auth.UserResponse;
import com.r2rfinance.onboarding.security.CurrentUser;
import com.r2rfinance.onboarding.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Mounted at /api/v1/auth by WebConfig; declares only its resource path. */
@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @Operation(summary = "Log in with email and password", security = {})
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return auth.login(request, clientIp(http));
    }

    @Operation(summary = "Revoke the current session")
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(CurrentUser current) {
        auth.logout(current);
    }

    @Operation(summary = "The authenticated user")
    @GetMapping("/me")
    public UserResponse me(CurrentUser current) {
        return auth.me(current);
    }

    private static String clientIp(HttpServletRequest http) {
        String forwarded = http.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return http.getRemoteAddr();
    }
}
