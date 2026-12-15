package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.AuditLog;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    List<AuditLog> findByApplicationIdOrderByIdAsc(UUID applicationId);

    List<AuditLog> findByActionOrderByIdAsc(String action);
}
