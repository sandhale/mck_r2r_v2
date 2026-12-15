package com.r2rfinance.onboarding.mapper;

import com.r2rfinance.onboarding.dto.application.ApplicationResponse;
import com.r2rfinance.onboarding.dto.application.EligibilityResponse;
import com.r2rfinance.onboarding.model.Application;
import com.r2rfinance.onboarding.model.EligibilityAssessment;
import org.springframework.stereotype.Component;

@Component
public class ApplicationMapper {

    public ApplicationResponse toResponse(Application a, EligibilityAssessment assessment) {
        EligibilityResponse eligibility = assessment == null ? null
                : new EligibilityResponse(assessment.isEligible(), assessment.getAssessedAt());
        return new ApplicationResponse(a.getId(), a.getProductCode(), a.getLifecycleState().name(), a.getCreatedAt(),
                a.getUpdatedAt(), a.getVersion(), eligibility, null);
    }
}
