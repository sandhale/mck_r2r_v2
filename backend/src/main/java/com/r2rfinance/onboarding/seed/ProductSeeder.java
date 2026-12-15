package com.r2rfinance.onboarding.seed;

import com.r2rfinance.onboarding.model.Product;
import com.r2rfinance.onboarding.model.ProductType;
import com.r2rfinance.onboarding.repository.ProductRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Idempotent: products are keyed by product_code. */
@Component
@Order(ProductSeeder.ORDER)
@ConditionalOnProperty(prefix = "app.seed", name = "enabled", havingValue = "true")
public class ProductSeeder implements ApplicationRunner {

    public static final int ORDER = SeedRunner.ORDER + 10;
    public static final String CURRENT = "CURRENT-STD";
    public static final String SAVINGS = "SAVINGS-EASY";

    private final ProductRepository products;

    public ProductSeeder(ProductRepository products) {
        this.products = products;
    }

    @Override
    public void run(ApplicationArguments args) {
        seed();
    }

    @Transactional
    public void seed() {
        save(new Product(CURRENT, ProductType.CURRENT, "Current account", "LOW", true));
        save(new Product(SAVINGS, ProductType.SAVINGS, "Easy-access savings account", "LOW", true));
    }

    private void save(Product p) {
        if (!products.existsById(p.getProductCode())) {
            products.save(p);
        }
    }
}
