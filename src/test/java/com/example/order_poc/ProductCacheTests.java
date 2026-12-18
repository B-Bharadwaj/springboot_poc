package com.example.order_poc;

import com.example.order_poc.dto.OrderLineRequest;
import com.example.order_poc.dto.PlaceOrderRequest;
import com.example.order_poc.dto.ProductRequest;
import com.example.order_poc.dto.ProductResponse;
import com.example.order_poc.model.Product;
import com.example.order_poc.model.User;
import com.example.order_poc.repository.OrderRepository;
import com.example.order_poc.repository.ProductRepository;
import com.example.order_poc.repository.UserRepository;
import com.example.order_poc.security.Viewer;
import com.example.order_poc.service.OrderService;
import com.example.order_poc.service.ProductService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cache.CacheManager;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// The caching rules on in-memory H2 with Spring's simple in-memory cache (Redis is not needed here).
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:cachetest;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.cache.type=simple",
        "app.orders.check-interval-seconds=3600"
})
class ProductCacheTests {

    private static final String USER_EMAIL = "cache-user@example.test";

    private final DataSource dataSource;
    private final ProductService productService;
    private final OrderService orderService;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final CacheManager cacheManager;
    private Long id;

    // Tells JUnit to let Spring fill the constructor arguments.
    @Autowired
    ProductCacheTests(DataSource dataSource, ProductService productService, OrderService orderService,
                      ProductRepository productRepository, OrderRepository orderRepository,
                      UserRepository userRepository, CacheManager cacheManager) {
        this.dataSource = dataSource;
        this.productService = productService;
        this.orderService = orderService;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.cacheManager = cacheManager;
    }

    @BeforeEach
    void freshData() throws Exception {
        // Safety: stop at once if this is not the in-memory database.
        try (Connection connection = dataSource.getConnection()) {
            assertThat(connection.getMetaData().getURL()).startsWith("jdbc:h2:mem:cachetest");
        }
        orderRepository.deleteAll();
        productRepository.deleteAll();
        userRepository.deleteAll();
        User user = new User();
        user.setName("Cache User");
        user.setEmail(USER_EMAIL);
        userRepository.save(user);
        id = productRepository.save(new Product(null, "Cached Lamp", 10.0, 50, "d")).getId();
        cacheManager.getCacheNames().forEach(name -> cacheManager.getCache(name).clear());
    }

    // Changes the row behind the cache's back, to tell a cache hit from a database read.
    private void setQuantityInDatabase(int quantity) {
        Product product = productRepository.findById(id).orElseThrow();
        product.setQuantity(quantity);
        productRepository.save(product);
    }

    @Test
    void aSecondReadComesFromTheCacheNotTheDatabase() {
        assertThat(productService.getById(id, Viewer.ADMIN).getQuantity()).isEqualTo(50);
        setQuantityInDatabase(40);

        assertThat(productService.getById(id, Viewer.ADMIN).getQuantity()).isEqualTo(50);
        assertThat(productService.getAll(Viewer.ADMIN).get(0).getQuantity()).isEqualTo(40);
        setQuantityInDatabase(30);
        assertThat(productService.getAll(Viewer.ADMIN).get(0).getQuantity()).isEqualTo(40);
    }

    @Test
    void theListIsAnArrayListSoTheJsonCacheCanReadItBack() {
        assertThat(productService.getAll(Viewer.GUEST)).isInstanceOf(java.util.ArrayList.class);
    }

    @Test
    void aCachedAdminViewIsNeverShownToAGuestOrUser() {
        ProductResponse admin = productService.getById(id, Viewer.ADMIN);
        List<ProductResponse> adminList = productService.getAll(Viewer.ADMIN);
        assertThat(admin.getQuantity()).isEqualTo(50);

        ProductResponse guest = productService.getById(id, Viewer.GUEST);
        ProductResponse user = productService.getById(id, Viewer.USER);
        assertThat(guest.getQuantity()).isNull();
        assertThat(user.getQuantity()).isNull();
        assertThat(productService.getAll(Viewer.GUEST).get(0).getQuantity()).isNull();
        assertThat(productService.getAll(Viewer.USER).get(0).getQuantity()).isNull();
        assertThat(adminList.get(0).getQuantity()).isEqualTo(50);
    }

    @Test
    void updateAndArchiveClearTheCache() {
        productService.getById(id, Viewer.GUEST);
        productService.getAll(Viewer.GUEST);

        productService.update(id, new ProductRequest("Renamed Lamp", 11.0, 50, "d"));
        assertThat(productService.getById(id, Viewer.GUEST).getName()).isEqualTo("Renamed Lamp");
        assertThat(productService.getAll(Viewer.GUEST).get(0).getName()).isEqualTo("Renamed Lamp");

        productService.delete(id);
        assertThat(productService.getAll(Viewer.GUEST)).isEmpty();
    }

    @Test
    void updateRefreshesTheProductForEveryRoleAndClearsOnlyTheList() {
        Long other = productRepository.save(new Product(null, "Other Lamp", 5.0, 9, "d")).getId();
        for (Viewer viewer : Viewer.values()) {
            productService.getById(id, viewer);
            productService.getById(other, viewer);
        }
        productService.getAll(Viewer.GUEST);
        // Change the other product behind the cache's back: a hit still shows the old value.
        Product row = productRepository.findById(other).orElseThrow();
        row.setName("Other Lamp (changed in the database)");
        productRepository.save(row);

        productService.update(id, new ProductRequest("Renamed Lamp", 11.0, 33, "d"));

        // The "Cache miss" path would load from the database; a hit returns the value put by update.
        for (Viewer viewer : Viewer.values()) {
            assertThat(cacheManager.getCache("product").get(id + ":" + viewer.name())).isNotNull();
            ProductResponse hit = productService.getById(id, viewer);
            assertThat(hit.getName()).isEqualTo("Renamed Lamp");
            assertThat(hit.getPrice()).isEqualTo(11.0);
        }
        assertThat(productService.getById(id, Viewer.ADMIN).getQuantity()).isEqualTo(33);
        assertThat(productService.getById(id, Viewer.GUEST).getQuantity()).isNull();
        // The other product's entry was not touched: still a hit with its old cached name.
        for (Viewer viewer : Viewer.values()) {
            assertThat(productService.getById(other, viewer).getName()).isEqualTo("Other Lamp");
        }
        // The list was cleared, so it is a miss and shows the new value.
        assertThat(cacheManager.getCache("products").get("GUEST")).isNull();
        assertThat(productService.getAll(Viewer.GUEST)).extracting(ProductResponse::getName)
                .contains("Renamed Lamp");
    }

    @Test
    void createClearsTheCachedList() {
        assertThat(productService.getAll(Viewer.ADMIN)).hasSize(1);

        productService.create(new ProductRequest("Second Lamp", 5.0, 5, "d"));

        assertThat(productService.getAll(Viewer.ADMIN)).hasSize(2);
    }

    @Test
    void placingAnOrderClearsTheCacheSoTheNewStockShows() {
        assertThat(productService.getById(id, Viewer.ADMIN).getQuantity()).isEqualTo(50);
        assertThat(productService.getAll(Viewer.ADMIN).get(0).getQuantity()).isEqualTo(50);

        orderService.placeOrder(USER_EMAIL, new PlaceOrderRequest(List.of(new OrderLineRequest(id, 4))));

        assertThat(productService.getById(id, Viewer.ADMIN).getQuantity()).isEqualTo(46);
        assertThat(productService.getAll(Viewer.ADMIN).get(0).getQuantity()).isEqualTo(46);
    }
}
