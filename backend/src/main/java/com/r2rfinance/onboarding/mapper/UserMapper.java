package com.r2rfinance.onboarding.mapper;

import com.r2rfinance.onboarding.dto.auth.UserResponse;
import com.r2rfinance.onboarding.model.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {
        return new UserResponse(user.getId(), user.getEmail(), user.getDisplayName(), user.getRole().name());
    }
}
