package com.example.order_poc;

import com.example.order_poc.model.Order;
import com.example.order_poc.model.Product;
import com.example.order_poc.model.User;
import com.example.order_poc.repository.OrderRepository;
import com.example.order_poc.repository.ProductRepository;
import com.example.order_poc.repository.UserRepository;
import com.example.order_poc.seed.DataSeeder;
import com.example.order_poc.service.OrderStatusService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import javax.sql.DataSource;
import java.sql.Connection;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

// Seeder and status rules, on an in-memory H2 database only.
// Properties here win over every application-*.yml file.
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:seedtest;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "app.orders.shipped-after-minutes=10",
        "app.orders.delivered-after-minutes=20",
        "app.orders.check-interval-seconds=3600"
})
class SeederAndStatusFlowTests {

    private final DataSource dataSource;
    private final DataSeeder dataSeeder;
    private final OrderStatusService orderStatusService;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    // Tells JUnit to let Spring fill the constructor arguments.
    @Autowired
    SeederAndStatusFlowTests(DataSource dataSource, DataSeeder dataSeeder, OrderStatusService orderStatusService,
                             ProductRepository productRepository, UserRepository userRepository,
                             OrderRepository orderRepository) {
        this.dataSource = dataSource;
        this.dataSeeder = dataSeeder;
        this.orderStatusService = orderStatusService;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    // Runs before each test: empty every H2 table.
    @BeforeEach
    void emptyTables() throws Exception {
        // Safety: stop at once if this is not the in-memory database.
        try (Connection connection = dataSource.getConnection()) {
            assertThat(connection.getMetaData().getURL()).startsWith("jdbc:h2:mem:seedtest");
        }
        orderRepository.deleteAll();
        productRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void seedsExactlyTheFiveProductsWithFullStock() {
        dataSeeder.run();

        Map<String, Product> byName = productRepository.findAll().stream()
                .collect(Collectors.toMap(Product::getName, p -> p));
        assertThat(byName.keySet()).containsExactlyInAnyOrder(
                "BlueArmor C10", "BlueArmor C20", "BlueArmor C30", "BlueArmor C40", "BlueArmor C50");
        assertThat(byName.get("BlueArmor C10").getPrice()).isEqualTo(2499.00);
        assertThat(byName.get("BlueArmor C20").getPrice()).isEqualTo(5999.00);
        assertThat(byName.get("BlueArmor C30").getPrice()).isEqualTo(8999.00);
        assertThat(byName.get("BlueArmor C40").getPrice()).isEqualTo(12999.00);
        assertThat(byName.get("BlueArmor C50").getPrice()).isEqualTo(18999.00);
        assertThat(byName.get("BlueArmor C10").getQuantity()).isEqualTo(40);
        assertThat(byName.get("BlueArmor C20").getQuantity()).isEqualTo(30);
        assertThat(byName.get("BlueArmor C30").getQuantity()).isEqualTo(25);
        assertThat(byName.get("BlueArmor C40").getQuantity()).isEqualTo(15);
        // Below 5, so it shows the low-stock badge.
        assertThat(byName.get("BlueArmor C50").getQuantity()).isEqualTo(4);
        assertThat(byName.get("BlueArmor C10").getDescription())
                .isEqualTo("Audio door intercom, 2-wire, single call button");
        assertThat(byName.get("BlueArmor C50").getDescription())
                .isEqualTo("Smart IP intercom, 10 inch screen, multi-apartment support");
    }

    @Test
    void createsNoUsersAndNoOrders() {
        dataSeeder.run();

        assertThat(productRepository.count()).isEqualTo(5);
        assertThat(userRepository.count()).isZero();
        assertThat(orderRepository.count()).isZero();
    }

    @Test
    void leavesExistingUsersAndOrdersUntouched() {
        User user = newUser("keep@example.test");
        Long orderId = saveOrder(user, "PLACED", 0);

        dataSeeder.run();

        assertThat(userRepository.count()).isEqualTo(1);
        assertThat(userRepository.findByEmail("keep@example.test").orElseThrow().getName()).isEqualTo("Test User");
        assertThat(orderRepository.count()).isEqualTo(1);
        assertThat(orderRepository.findById(orderId).orElseThrow().getStatus()).isEqualTo("PLACED");
        assertThat(productRepository.count()).isEqualTo(5);
    }

    @Test
    void doesNothingWhenProductsAlreadyExist() {
        productRepository.save(new Product(null, "Existing product", 1.0, 1, null));

        dataSeeder.run();

        assertThat(productRepository.findAll()).extracting(Product::getName).containsExactly("Existing product");
    }

    @Test
    void doesNothingWhenRunTwice() {
        dataSeeder.run();
        dataSeeder.run();

        assertThat(productRepository.count()).isEqualTo(5);
    }

    @Test
    void advancesOrdersByAgeAndNeverTouchesDeliveredOnes() {
        User user = newUser("status@example.test");
        Long freshPlaced = saveOrder(user, "PLACED", 0);
        Long placedPastShipping = saveOrder(user, "PLACED", 11);
        Long placedPastDelivery = saveOrder(user, "PLACED", 25);
        Long shippedNotYetDue = saveOrder(user, "SHIPPED", 12);
        Long shippedPastDelivery = saveOrder(user, "SHIPPED", 25);
        Long deliveredLongAgo = saveOrder(user, "DELIVERED", 9000);
        Long oldStatusName = saveOrder(user, "NEW", 9000);

        orderStatusService.advanceStatuses();

        assertThat(statusOf(freshPlaced)).isEqualTo("PLACED");
        assertThat(statusOf(placedPastShipping)).isEqualTo("SHIPPED");
        assertThat(statusOf(placedPastDelivery)).isEqualTo("DELIVERED");
        assertThat(statusOf(shippedNotYetDue)).isEqualTo("SHIPPED");
        assertThat(statusOf(shippedPastDelivery)).isEqualTo("DELIVERED");
        assertThat(statusOf(deliveredLongAgo)).isEqualTo("DELIVERED");
        // Old rows with other status names are left alone.
        assertThat(statusOf(oldStatusName)).isEqualTo("NEW");

        // A second run finds nothing left to change.
        Map<String, Long> before = countByStatus(orderRepository.findAll());
        orderStatusService.advanceStatuses();
        assertThat(countByStatus(orderRepository.findAll())).isEqualTo(before);
    }

    @Test
    void reportsWhetherAnyOrderIsStillActive() {
        User user = newUser("active@example.test");
        assertThat(orderStatusService.hasActiveOrders()).isFalse();

        saveOrder(user, "DELIVERED", 9000);
        saveOrder(user, "NEW", 9000);
        assertThat(orderStatusService.hasActiveOrders()).isFalse();

        saveOrder(user, "SHIPPED", 12);
        assertThat(orderStatusService.hasActiveOrders()).isTrue();
    }

    @Test
    void oneTickAdvancesThenSaysWhetherWorkRemains() {
        User user = newUser("tick@example.test");
        Long due = saveOrder(user, "PLACED", 25);
        Long fresh = saveOrder(user, "PLACED", 0);

        // The old order is delivered; the fresh one keeps the timer alive.
        assertThat(orderStatusService.tick()).isTrue();
        assertThat(statusOf(due)).isEqualTo("DELIVERED");
        assertThat(statusOf(fresh)).isEqualTo("PLACED");

        // Only a delivered order is left, so the timer may stop.
        orderRepository.deleteById(fresh);
        assertThat(orderStatusService.tick()).isFalse();
        assertThat(statusOf(due)).isEqualTo("DELIVERED");
    }

    private User newUser(String email) {
        User user = new User();
        user.setName("Test User");
        user.setEmail(email);
        return userRepository.save(user);
    }

    private Long saveOrder(User user, String status, long ageMinutes) {
        Order order = new Order();
        order.setUser(user);
        order.setStatus(status);
        // Unique across all test orders, so the (user, number) key holds.
        order.setOrderNumber((int) orderRepository.count() + 1);
        order.setCreatedAt(LocalDateTime.now().minusMinutes(ageMinutes));
        return orderRepository.save(order).getId();
    }

    private String statusOf(Long id) {
        return orderRepository.findById(id).orElseThrow().getStatus();
    }

    private Map<String, Long> countByStatus(List<Order> orders) {
        return orders.stream().collect(Collectors.groupingBy(Order::getStatus, Collectors.counting()));
    }
}
