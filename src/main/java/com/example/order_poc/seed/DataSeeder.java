package com.example.order_poc.seed;

import com.example.order_poc.model.Product;
import com.example.order_poc.repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

// Startup seeder: inserts the sample products into an empty table.
// Spring creates and manages this class as a bean.
@Component
public class DataSeeder implements CommandLineRunner {

    private final ProductRepository productRepository;

    // Spring passes in the product repository (constructor injection).
    public DataSeeder(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    // Implements CommandLineRunner.run; runs once after startup.
    @Override
    public void run(String... args) {
        // SELECT COUNT; skip seeding if products already exist.
        if (productRepository.count() > 0) {
            return;
        }
        // INSERTs the five sample products.
        productRepository.saveAll(List.of(
                new Product(null, "BlueArmor C10", 2499.00, 40, "Audio door intercom, 2-wire, single call button"),
                new Product(null, "BlueArmor C20", 5999.00, 30, "Video door intercom, 4.3 inch screen, night vision"),
                new Product(null, "BlueArmor C30", 8999.00, 25,
                        "Video door intercom, 7 inch touch screen, remote door unlock"),
                new Product(null, "BlueArmor C40", 12999.00, 15, "Wi-Fi video intercom, mobile app, motion alerts"),
                // Stock 4 shows the low-stock badge (below 5).
                new Product(null, "BlueArmor C50", 18999.00, 4,
                        "Smart IP intercom, 10 inch screen, multi-apartment support")));
    }
}
