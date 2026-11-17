package com.example.order_poc.service;

import com.example.order_poc.config.AppProperties;
import com.example.order_poc.dto.ProductRequest;
import com.example.order_poc.dto.ProductResponse;
import com.example.order_poc.exception.ResourceNotFoundException;
import com.example.order_poc.mapper.ProductMapper;
import com.example.order_poc.model.Product;
import com.example.order_poc.repository.ProductRepository;
import com.example.order_poc.security.Viewer;
import org.springframework.stereotype.Service;

import java.util.List;

// Service layer: product logic; calls the repository and the mapper.
// Spring creates and manages this class as a bean.
@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final int lowThreshold;

    // Spring passes in the repository, mapper and settings (constructor injection).
    public ProductService(ProductRepository productRepository, ProductMapper productMapper,
                          AppProperties appProperties) {
        this.productRepository = productRepository;
        this.productMapper = productMapper;
        this.lowThreshold = appProperties.stock().lowThreshold();
    }

    public List<ProductResponse> getAll(Viewer viewer) {
        // SELECT all products, then convert each to a response DTO.
        return toResponses(productRepository.findAll(), viewer);
    }

    public ProductResponse getById(Long id, Viewer viewer) {
        // Unknown id throws ResourceNotFoundException, which returns 404.
        return toResponse(findProduct(id), viewer);
    }

    public List<ProductResponse> searchByName(String name, Viewer viewer) {
        // Trimmed; a blank name matches every product.
        return toResponses(productRepository.findByNameContainingIgnoreCase(name.trim()), viewer);
    }

    public List<ProductResponse> findUpToPrice(double maxPrice, Viewer viewer) {
        // Derived query: WHERE price <= ?, inclusive.
        return toResponses(productRepository.findByPriceLessThanEqual(maxPrice), viewer);
    }

    public ProductResponse create(ProductRequest request) {
        Product product = productMapper.toEntity(request);
        // id is null, so save() runs an INSERT; admins get the full view.
        return toResponse(productRepository.save(product), Viewer.ADMIN);
    }

    public ProductResponse update(Long id, ProductRequest request) {
        // Fails with 404 if the product does not exist.
        findProduct(id);
        Product product = productMapper.toEntity(request);
        // id is set, so save() runs an UPDATE.
        product.setId(id);
        return toResponse(productRepository.save(product), Viewer.ADMIN);
    }

    public void delete(Long id) {
        // 404 if missing, instead of silently deleting nothing.
        findProduct(id);
        // Runs a DELETE for this row.
        productRepository.deleteById(id);
    }

    private ProductResponse toResponse(Product product, Viewer viewer) {
        return productMapper.toResponse(product, viewer, lowThreshold);
    }

    private List<ProductResponse> toResponses(List<Product> products, Viewer viewer) {
        return products.stream().map(p -> toResponse(p, viewer)).toList();
    }

    private Product findProduct(Long id) {
        // SELECT by id; lambda throws 404 when no row found.
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id " + id));
    }
}
