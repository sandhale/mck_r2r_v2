package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.IdentityVerification;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IdentityVerificationRepository extends JpaRepository<IdentityVerification, UUID> {

    Optional<IdentityVerification> findFirstByApplicationIdOrderByCreatedAtDesc(UUID applicationId);
}
