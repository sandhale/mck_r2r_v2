package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.Applicant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface ApplicantRepository extends JpaRepository<Applicant, UUID> {

    Optional<Applicant> findByApplicationId(UUID applicationId);

    @Query("select p from Applicant p where p.applicationId in "
            + "(select a.id from Application a where a.applicantId = :userId)")
    List<Applicant> findByOwner(@Param("userId") UUID userId);

    @Transactional
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from Applicant p where p.applicationId = :applicationId")
    void deleteByApplicationId(@Param("applicationId") UUID applicationId);
}
