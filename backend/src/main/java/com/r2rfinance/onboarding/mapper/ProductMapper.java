package com.r2rfinance.onboarding.mapper;

import com.r2rfinance.onboarding.dto.product.ProductResponse;
import com.r2rfinance.onboarding.model.Product;
import org.springframework.stereotype.Component;

@Component
public class ProductMapper {

    public ProductResponse toResponse(Product p) {
        return new ProductResponse(p.getProductCode(), p.getProductType().name(), p.getName(), p.getRiskBand());
    }
}
