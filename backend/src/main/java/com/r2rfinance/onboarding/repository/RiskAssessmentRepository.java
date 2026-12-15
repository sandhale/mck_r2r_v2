package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.RiskAssessment;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RiskAssessmentRepository extends JpaRepository<RiskAssessment, UUID> {

    Optional<RiskAssessment> findByApplicationId(UUID applicationId);
}
