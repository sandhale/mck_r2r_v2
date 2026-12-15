package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.IdentityDocument;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IdentityDocumentRepository extends JpaRepository<IdentityDocument, UUID> {

    boolean existsByApplicationId(UUID applicationId);

    List<IdentityDocument> findByApplicationId(UUID applicationId);
}
