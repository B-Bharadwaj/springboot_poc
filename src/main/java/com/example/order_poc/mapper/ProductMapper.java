package com.example.order_poc.mapper;

import com.example.order_poc.dto.Availability;
import com.example.order_poc.dto.ProductRequest;
import com.example.order_poc.dto.ProductResponse;
import com.example.order_poc.model.Product;
import com.example.order_poc.security.Viewer;
import org.springframework.stereotype.Component;

// Mapper layer: converts between product DTOs and the entity.
// Spring creates and manages this class as a bean.
@Component
public class ProductMapper {

    // id null: the database assigns it on INSERT.
    public Product toEntity(ProductRequest request) {
        return new Product(null, request.getName(), request.getPrice(), request.getQuantity(),
                request.getDescription());
    }

    // Guests never see numbers or LOW_STOCK; users see stockLeft when low.
    public ProductResponse toResponse(Product product, Viewer viewer, int lowThreshold) {
        int quantity = product.getQuantity();
        Availability availability = quantity <= 0 ? Availability.OUT_OF_STOCK
                : quantity < lowThreshold ? Availability.LOW_STOCK : Availability.IN_STOCK;
        boolean low = availability == Availability.LOW_STOCK;
        ProductResponse response = new ProductResponse(product.getId(), product.getName(), product.getPrice(),
                product.getDescription(), availability, null, null);
        switch (viewer) {
            case ADMIN -> response.setQuantity(quantity);
            case USER -> response.setStockLeft(low ? quantity : null);
            case GUEST -> response.setAvailability(low ? Availability.IN_STOCK : availability);
        }
        return response;
    }
}
