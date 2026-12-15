package com.r2rfinance.onboarding.mapper;

import com.r2rfinance.onboarding.dto.screening.RiskAssessmentResponse;
import com.r2rfinance.onboarding.model.RiskAssessment;
import org.springframework.stereotype.Component;

@Component
public class ScreeningMapper {

    public RiskAssessmentResponse toResponse(RiskAssessment r) {
        return new RiskAssessmentResponse(r.getId(), r.getRating().name(), r.getRiskScore(), r.isRequiresEdd(),
                r.getAssessedAt());
    }
}
