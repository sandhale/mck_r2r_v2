package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.PolicyKey;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PolicyKeyRepository extends JpaRepository<PolicyKey, String> {
}
