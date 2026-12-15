package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.EligibilityAssessment;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EligibilityAssessmentRepository extends JpaRepository<EligibilityAssessment, UUID> {

    Optional<EligibilityAssessment> findFirstByApplicationIdOrderByAssessedAtDesc(UUID applicationId);
}
