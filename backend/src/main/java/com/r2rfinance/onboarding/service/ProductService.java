package com.r2rfinance.onboarding.service;

import com.r2rfinance.onboarding.dto.product.ProductResponse;
import com.r2rfinance.onboarding.mapper.ProductMapper;
import com.r2rfinance.onboarding.repository.ProductRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {

    private final ProductRepository products;
    private final ProductMapper mapper;

    public ProductService(ProductRepository products, ProductMapper mapper) {
        this.products = products;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> listActive() {
        return products.findByActiveTrueOrderByProductCodeAsc().stream().map(mapper::toResponse).toList();
    }
}
