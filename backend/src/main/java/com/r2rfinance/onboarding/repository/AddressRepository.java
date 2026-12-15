package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.Address;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface AddressRepository extends JpaRepository<Address, UUID> {

    List<Address> findByApplicationIdOrderByFromDateDesc(UUID applicationId);

    @Transactional
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from Address a where a.applicationId = :applicationId")
    void deleteByApplicationId(@Param("applicationId") UUID applicationId);
}
