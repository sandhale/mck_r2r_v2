package com.r2rfinance.onboarding.seed;

import static org.assertj.core.api.Assertions.assertThat;

import com.r2rfinance.onboarding.repository.AddressRepository;
import com.r2rfinance.onboarding.repository.ApplicationRepository;
import com.r2rfinance.onboarding.repository.DeclarationRepository;
import com.r2rfinance.onboarding.repository.ProductRepository;
import com.r2rfinance.onboarding.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

@IntegrationTest
class SeedIdempotencyTest {

    @Autowired ProductSeeder productSeeder;
    @Autowired ApplicationSeeder applicationSeeder;
    @Autowired ProductRepository products;
    @Autowired ApplicationRepository applications;
    @Autowired AddressRepository addresses;
    @Autowired DeclarationRepository declarations;

    @Test
    void seedingTwiceLeavesSameRows() {
        productSeeder.seed();
        applicationSeeder.seed();
        long apps = applications.count();
        long addr = addresses.count();
        long decl = declarations.count();
        productSeeder.seed();
        applicationSeeder.seed();
        assertThat(products.count()).isEqualTo(2);
        assertThat(applications.count()).isEqualTo(apps);
        assertThat(addresses.count()).isEqualTo(addr);
        assertThat(declarations.count()).isEqualTo(decl);
        assertThat(applications.existsById(ApplicationSeeder.AMARA_CAPTURED_ID)).isTrue();
    }
}
