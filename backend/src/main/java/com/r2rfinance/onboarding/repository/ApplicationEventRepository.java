package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.ApplicationEvent;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApplicationEventRepository extends JpaRepository<ApplicationEvent, Long> {

    List<ApplicationEvent> findByApplicationIdOrderByIdAsc(UUID applicationId);
}
