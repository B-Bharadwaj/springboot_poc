package com.example.order_poc;

import com.example.order_poc.dto.OrderLineRequest;
import com.example.order_poc.dto.OrderResponse;
import com.example.order_poc.dto.PlaceOrderRequest;
import com.example.order_poc.exception.InsufficientStockException;
import com.example.order_poc.model.Product;
import com.example.order_poc.model.User;
import com.example.order_poc.repository.OrderRepository;
import com.example.order_poc.repository.ProductRepository;
import com.example.order_poc.repository.UserRepository;
import com.example.order_poc.service.OrderService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Per-user order numbers on in-memory H2, built by the real Flyway migrations (with ddl-auto validate).
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:ordernumtest;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=20000",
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
class OrderNumberTests {

    private final DataSource dataSource;
    private final OrderService orderService;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private Long productId;

    // Tells JUnit to let Spring fill the constructor arguments.
    @Autowired
    OrderNumberTests(DataSource dataSource, OrderService orderService, UserRepository userRepository,
                     ProductRepository productRepository, OrderRepository orderRepository) {
        this.dataSource = dataSource;
        this.orderService = orderService;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
    }

    @BeforeEach
    void freshData() throws Exception {
        // Safety: stop at once if this is not the in-memory database.
        try (Connection connection = dataSource.getConnection()) {
            assertThat(connection.getMetaData().getURL()).startsWith("jdbc:h2:mem:ordernumtest");
        }
        orderRepository.deleteAll();
        productRepository.deleteAll();
        userRepository.deleteAll();
        productId = productRepository.save(new Product(null, "Test product", 10.0, 1000, null)).getId();
    }

    private String newUser(String email) {
        User user = new User();
        user.setName("User " + email);
        user.setEmail(email);
        userRepository.save(user);
        return email;
    }

    private PlaceOrderRequest request(int quantity) {
        return new PlaceOrderRequest(List.of(new OrderLineRequest(productId, quantity)));
    }

    @Test
    void fiveSequentialOrdersAreNumberedOneToFive() {
        String email = newUser("seq@example.test");

        List<Integer> numbers = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            numbers.add(orderService.placeOrder(email, request(1)).getOrderNumber());
        }

        assertThat(numbers).containsExactly(1, 2, 3, 4, 5);
        assertThat(userRepository.findByEmail(email).orElseThrow().getOrderCounter()).isEqualTo(5);
    }

    @Test
    void eachUserStartsAtOne() {
        String alice = newUser("alice@example.test");
        String bob = newUser("bob@example.test");

        OrderResponse a1 = orderService.placeOrder(alice, request(1));
        OrderResponse b1 = orderService.placeOrder(bob, request(1));
        OrderResponse a2 = orderService.placeOrder(alice, request(1));
        OrderResponse b2 = orderService.placeOrder(bob, request(1));

        assertThat(a1.getOrderNumber()).isEqualTo(1);
        assertThat(b1.getOrderNumber()).isEqualTo(1);
        assertThat(a2.getOrderNumber()).isEqualTo(2);
        assertThat(b2.getOrderNumber()).isEqualTo(2);
        // The database ids stay different and unchanged.
        assertThat(List.of(a1.getId(), b1.getId(), a2.getId(), b2.getId())).doesNotHaveDuplicates();
    }

    @Test
    void concurrentOrdersOfOneUserGetDifferentConsecutiveNumbers() throws Exception {
        String email = newUser("race@example.test");
        int threads = 8;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch go = new CountDownLatch(1);
        List<Future<Integer>> futures = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            Callable<Integer> task = () -> {
                go.await();
                return orderService.placeOrder(email, request(1)).getOrderNumber();
            };
            futures.add(pool.submit(task));
        }
        go.countDown();
        List<Integer> numbers = new ArrayList<>();
        for (Future<Integer> future : futures) {
            // get() rethrows any failure, such as a unique-constraint error.
            numbers.add(future.get());
        }
        pool.shutdown();

        assertThat(numbers).doesNotHaveDuplicates();
        assertThat(numbers).containsExactlyInAnyOrder(1, 2, 3, 4, 5, 6, 7, 8);
        assertThat(userRepository.findByEmail(email).orElseThrow().getOrderCounter()).isEqualTo(8);
    }

    @Test
    void aFailedOrderDoesNotSkipANumber() {
        String email = newUser("fail@example.test");
        assertThat(orderService.placeOrder(email, request(1)).getOrderNumber()).isEqualTo(1);

        assertThatThrownBy(() -> orderService.placeOrder(email, request(5000)))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessage("Not enough stock for product 'Test product'");

        assertThat(userRepository.findByEmail(email).orElseThrow().getOrderCounter()).isEqualTo(1);
        assertThat(orderService.placeOrder(email, request(1)).getOrderNumber()).isEqualTo(2);
    }
}
