package com.example.order_poc.repository;

import com.example.order_poc.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

// Repository layer: database access for products.
// Spring Data generates the implementation; CRUD methods are inherited.
public interface ProductRepository extends JpaRepository<Product, Long> {

    // Derived query: WHERE active = true.
    List<Product> findByActiveTrue();

    // Derived query: active products whose name contains the text, any case.
    List<Product> findByNameContainingIgnoreCaseAndActiveTrue(String name);

    // Derived query: active products with price <= ?, inclusive.
    List<Product> findByPriceLessThanEqualAndActiveTrue(double maxPrice);
}
