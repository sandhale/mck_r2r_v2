package com.r2rfinance.onboarding.repository;

import com.r2rfinance.onboarding.model.Product;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, String> {

    List<Product> findByActiveTrueOrderByProductCodeAsc();

    Optional<Product> findByProductCodeAndActiveTrue(String productCode);
}
