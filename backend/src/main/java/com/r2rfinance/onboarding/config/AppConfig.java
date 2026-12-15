package com.r2rfinance.onboarding.config;

import java.time.Clock;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
@EnableConfigurationProperties(AppProperties.class)
public class AppConfig {

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }

    @Bean
    PasswordEncoder passwordEncoder(AppProperties props) {
        int strength = props.security().bcryptStrength();
        if (strength < 12) {
            throw new IllegalStateException("app.security.bcrypt-strength must be >= 12 but was " + strength);
        }
        return new BCryptPasswordEncoder(strength);
    }
}
