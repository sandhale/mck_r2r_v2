package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.ScreeningResult;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScreeningResultRepository extends JpaRepository<ScreeningResult, UUID> {

    boolean existsByApplicationId(UUID applicationId);

    List<ScreeningResult> findByApplicationId(UUID applicationId);
}
