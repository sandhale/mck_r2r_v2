package com.r2rfinance.onboarding.controller;

import com.r2rfinance.onboarding.dto.product.ProductResponse;
import com.r2rfinance.onboarding.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/products")
public class ProductController {

    private final ProductService products;

    public ProductController(ProductService products) {
        this.products = products;
    }

    @Operation(summary = "List active products (bare array)")
    @GetMapping
    public List<ProductResponse> list() {
        return products.listActive();
    }
}
