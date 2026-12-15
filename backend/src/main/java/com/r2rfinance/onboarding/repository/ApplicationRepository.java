package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.Application;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ApplicationRepository extends JpaRepository<Application, UUID> {

    /** Ownership-scoped lookup: empty when the application does not exist or belongs to someone else. */
    @Query("select a from Application a where a.id = :applicationId and a.applicantId = :applicantId")
    Optional<Application> findOwned(@Param("applicationId") UUID applicationId, @Param("applicantId") UUID applicantId);

    Optional<Application> findByApplicantIdAndIdempotencyKey(UUID applicantId, String idempotencyKey);
}
