package com.example.order_poc;

import com.example.order_poc.dto.ProductResponse;
import com.example.order_poc.model.Product;
import com.example.order_poc.repository.ProductRepository;
import com.example.order_poc.security.Viewer;
import com.example.order_poc.service.ProductService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// Search and price filter, on an in-memory H2 database only.
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:searchtest;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect"
})
class ProductSearchTests {

    private final DataSource dataSource;
    private final ProductService productService;
    private final ProductRepository productRepository;

    // Tells JUnit to let Spring fill the constructor arguments.
    @Autowired
    ProductSearchTests(DataSource dataSource, ProductService productService, ProductRepository productRepository) {
        this.dataSource = dataSource;
        this.productService = productService;
        this.productRepository = productRepository;
    }

    @BeforeEach
    void freshProducts() throws Exception {
        // Safety: stop at once if this is not the in-memory database.
        try (Connection connection = dataSource.getConnection()) {
            assertThat(connection.getMetaData().getURL()).startsWith("jdbc:h2:mem:searchtest");
        }
        productRepository.deleteAll();
        productRepository.save(new Product(null, "BlueArmor C10", 2499.00, 40, null));
        productRepository.save(new Product(null, "BlueArmor C20", 5999.00, 30, null));
        productRepository.save(new Product(null, "BlueArmor C30", 8999.00, 25, null));
    }

    private List<String> names(List<ProductResponse> products) {
        return products.stream().map(ProductResponse::getName).toList();
    }

    @Test
    void partOfTheNameMatchesInAnyCase() {
        assertThat(names(productService.searchByName("blue", Viewer.GUEST))).hasSize(3);
        assertThat(names(productService.searchByName("ARMOR", Viewer.GUEST))).hasSize(3);
        assertThat(names(productService.searchByName("c2", Viewer.GUEST))).containsExactly("BlueArmor C20");
    }

    @Test
    void aNameThatMatchesNothingReturnsAnEmptyList() {
        assertThat(productService.searchByName("keyboard", Viewer.GUEST)).isEmpty();
    }

    @Test
    void aBlankNameReturnsEverything() {
        assertThat(productService.searchByName("", Viewer.GUEST)).hasSize(3);
        assertThat(productService.searchByName("   ", Viewer.GUEST)).hasSize(3);
    }

    @Test
    void theNameIsTrimmedBeforeSearching() {
        assertThat(names(productService.searchByName("  c20  ", Viewer.GUEST))).containsExactly("BlueArmor C20");
    }

    @Test
    void maxPriceEqualToAPriceIncludesThatProduct() {
        assertThat(names(productService.findUpToPrice(5999.00, Viewer.GUEST)))
                .containsExactlyInAnyOrder("BlueArmor C10", "BlueArmor C20");
        assertThat(names(productService.findUpToPrice(5998.99, Viewer.GUEST))).containsExactly("BlueArmor C10");
        assertThat(productService.findUpToPrice(100, Viewer.GUEST)).isEmpty();
    }
}
