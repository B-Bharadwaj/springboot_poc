package com.example.order_poc.service;

import com.example.order_poc.config.AppProperties;
import com.example.order_poc.dto.ProductRequest;
import com.example.order_poc.dto.ProductResponse;
import com.example.order_poc.exception.ResourceNotFoundException;
import com.example.order_poc.mapper.ProductMapper;
import com.example.order_poc.model.Product;
import com.example.order_poc.repository.ProductRepository;
import com.example.order_poc.security.Viewer;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

// Service layer: product logic; calls the repository and the mapper.
// Spring creates and manages this class as a bean.
@Service
// Lombok: creates a "log" logger for this class.
@Slf4j
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final CacheManager cacheManager;
    private final int lowThreshold;

    // Spring passes in the repository, mapper, cache manager and settings (constructor injection).
    public ProductService(ProductRepository productRepository, ProductMapper productMapper,
                          CacheManager cacheManager, AppProperties appProperties) {
        this.productRepository = productRepository;
        this.productMapper = productMapper;
        this.cacheManager = cacheManager;
        this.lowThreshold = appProperties.stock().lowThreshold();
    }

    // Cached per viewer (key GUEST/USER/ADMIN), so one role never gets another role's view.
    // Stores the return value in Redis; the body runs only on a cache miss.
    @Cacheable(cacheNames = "products", key = "#viewer.name()")
    public List<ProductResponse> getAll(Viewer viewer) {
        log.info("Cache miss: loading the product list for {} from the database", viewer);
        // SELECT active products, then convert each to a response DTO.
        return toResponses(productRepository.findByActiveTrue(), viewer);
    }

    // Cached per product and viewer, for example "5:ADMIN".
    @Cacheable(cacheNames = "product", key = "#id + ':' + #viewer.name()")
    public ProductResponse getById(Long id, Viewer viewer) {
        log.info("Cache miss: loading product {} for {} from the database", id, viewer);
        // Unknown id throws ResourceNotFoundException, which returns 404.
        return toResponse(findProduct(id), viewer);
    }

    public List<ProductResponse> searchByName(String name, Viewer viewer) {
        // Trimmed; a blank name matches every product.
        return toResponses(productRepository.findByNameContainingIgnoreCaseAndActiveTrue(name.trim()), viewer);
    }

    public List<ProductResponse> findUpToPrice(double maxPrice, Viewer viewer) {
        // Active products only: WHERE price <= ?, inclusive.
        return toResponses(productRepository.findByPriceLessThanEqualAndActiveTrue(maxPrice), viewer);
    }

    // Clears every cached product entry once this method returns.
    @CacheEvict(cacheNames = {"product", "products"}, allEntries = true)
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
        Product saved = productRepository.save(product);
        // Write-through for update: put one copy per role, clear the list.
        Cache single = cacheManager.getCache("product");
        if (single != null) {
            for (Viewer viewer : Viewer.values()) {
                single.put(id + ":" + viewer.name(), toResponse(saved, viewer));
            }
        }
        Cache list = cacheManager.getCache("products");
        if (list != null) {
            list.clear();
        }
        return toResponse(saved, Viewer.ADMIN);
    }

    @CacheEvict(cacheNames = {"product", "products"}, allEntries = true)
    public void delete(Long id) {
        // 404 if missing or already archived.
        Product product = findProduct(id);
        // Archive: UPDATE active = false; the row stays for old orders.
        product.setActive(false);
        productRepository.save(product);
    }

    private ProductResponse toResponse(Product product, Viewer viewer) {
        return productMapper.toResponse(product, viewer, lowThreshold);
    }

    private List<ProductResponse> toResponses(List<Product> products, Viewer viewer) {
        // An ArrayList, not toList(): the cache JSON needs a non-final list type to read it back.
        return products.stream().map(p -> toResponse(p, viewer)).collect(Collectors.toCollection(ArrayList::new));
    }

    private Product findProduct(Long id) {
        // SELECT by id; an archived product counts as not found (404).
        return productRepository.findById(id)
                .filter(Product::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id " + id));
    }
}
