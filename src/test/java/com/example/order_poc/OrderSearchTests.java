package com.example.order_poc;

import com.example.order_poc.model.User;
import com.example.order_poc.repository.OrderRepository;
import com.example.order_poc.repository.UserRepository;
import com.example.order_poc.security.JwtService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import javax.sql.DataSource;
import java.sql.Connection;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Order ID and user name filters on GET /api/orders/page, through the real security filters, on in-memory H2.
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:ordersearchtest;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "app.orders.check-interval-seconds=3600"
})
class OrderSearchTests {

    private static final String ALICE = "alice@example.test";
    private static final String BOB = "bob@example.test";
    private static final String ADMIN = "admin@example.test";

    private final DataSource dataSource;
    private final JdbcTemplate jdbc;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final JwtService jwtService;
    private final MockMvc mvc;
    private LocalDateTime time;

    // Tells JUnit to let Spring fill the constructor arguments.
    @Autowired
    OrderSearchTests(DataSource dataSource, UserRepository userRepository, OrderRepository orderRepository,
                     JwtService jwtService, WebApplicationContext context,
                     @Qualifier("springSecurityFilterChain") Filter securityFilters) {
        this.dataSource = dataSource;
        this.jdbc = new JdbcTemplate(dataSource);
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.jwtService = jwtService;
        this.mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(securityFilters).build();
    }

    @BeforeEach
    void orders() throws Exception {
        // Safety: stop at once if this is not the in-memory database.
        try (Connection connection = dataSource.getConnection()) {
            assertThat(connection.getMetaData().getURL()).startsWith("jdbc:h2:mem:ordersearchtest");
        }
        orderRepository.deleteAll();
        userRepository.deleteAll();
        time = LocalDateTime.of(2026, 1, 1, 10, 0);
        Long alice = user("Alice Smith", ALICE);
        Long bob = user("Bob Jones", BOB);
        Long pct = user("Ann 100% Real", "pct@example.test");
        Long noPct = user("Ann 1000 Real", "nopct@example.test");
        // Explicit ids, so 12 and 120 both exist; created in this order.
        order(12, alice, 1);
        order(120, bob, 1);
        order(300, alice, 2);
        order(200, bob, 2);
        order(301, alice, 3);
        order(400, pct, 1);
        order(401, noPct, 1);
    }

    private Long user(String name, String email) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        return userRepository.save(user).getId();
    }

    private void order(long id, Long userId, int orderNumber) {
        time = time.plusMinutes(1);
        jdbc.update("insert into orders (id, user_id, order_number, status, created_at) values (?, ?, ?, 'PLACED', ?)",
                id, userId, orderNumber, time);
    }

    private ResultActions page(String email, String role, String query) throws Exception {
        String token = jwtService.generateToken(email, role);
        MockHttpServletRequestBuilder request = get("/api/orders/page").header("Authorization", "Bearer " + token);
        // Plain values, sent as real query parameters (no manual URL encoding).
        for (String pair : query.split("&")) {
            String[] parts = pair.split("=", 2);
            request.param(parts[0], parts[1]);
        }
        return mvc.perform(request);
    }

    private ResultActions ok(String email, String role, String query) throws Exception {
        return page(email, role, query).andExpect(status().isOk());
    }

    @Test
    void adminFindsAnyOrderById() throws Exception {
        ok(ADMIN, "ADMIN", "orderId=120")
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(120))
                .andExpect(jsonPath("$.content[0].orderNumber").value(1))
                .andExpect(jsonPath("$.content[0].userName").value("Bob Jones"));
    }

    @Test
    void userGetsAnEmptyPageForSomeoneElsesOrMissingId() throws Exception {
        for (String id : new String[]{"120", "999", "0", "-5"}) {
            ok(ALICE, "USER", "orderId=" + id)
                    .andExpect(jsonPath("$.totalElements").value(0))
                    .andExpect(jsonPath("$.totalPages").value(0))
                    .andExpect(jsonPath("$.content").isEmpty());
        }
    }

    @Test
    void userFindsOwnOrderById() throws Exception {
        ok(ALICE, "USER", "orderId=300")
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(300))
                .andExpect(jsonPath("$.content[0].orderNumber").value(2));
    }

    @Test
    void orderIdIsAnExactMatch() throws Exception {
        ok(ADMIN, "ADMIN", "orderId=12")
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[*].id", contains(12)));
    }

    @Test
    void adminSearchesUserNameContainsAnyCase() throws Exception {
        for (String name : new String[]{"ali", "ALI", "  aLiCe  "}) {
            ok(ADMIN, "ADMIN", "userName=" + name + "&sort=id,asc")
                    .andExpect(jsonPath("$.totalElements").value(3))
                    .andExpect(jsonPath("$.content[*].id", contains(12, 300, 301)));
        }
        ok(ADMIN, "ADMIN", "userName=   ").andExpect(jsonPath("$.totalElements").value(7));
    }

    @Test
    void userNameIsIgnoredForAUser() throws Exception {
        ok(ALICE, "USER", "userName=bob&sort=id,asc")
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content[*].id", contains(12, 300, 301)));
    }

    @Test
    void bothFiltersCombine() throws Exception {
        ok(ADMIN, "ADMIN", "orderId=12&userName=alice")
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(12));
        ok(ADMIN, "ADMIN", "orderId=12&userName=bob")
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void percentAndUnderscoreAreLiteral() throws Exception {
        ok(ADMIN, "ADMIN", "userName=100%")
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(400));
        ok(ADMIN, "ADMIN", "userName=Ann_").andExpect(jsonPath("$.totalElements").value(0));
        ok(ADMIN, "ADMIN", "userName=%").andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void totalsReflectTheFilters() throws Exception {
        ok(ADMIN, "ADMIN", "userName=alice&size=2")
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.content.length()").value(2));
        ok(BOB, "USER", "size=1")
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.totalPages").value(2));
    }

    @Test
    void sortingAndPagingWorkWithAFilter() throws Exception {
        ok(ADMIN, "ADMIN", "userName=alice&size=2&page=0&sort=id,desc")
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.content[*].id", contains(301, 300)));
        ok(ADMIN, "ADMIN", "userName=alice&size=2&page=1&sort=id,desc")
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.content[*].id", contains(12)));
        ok(ADMIN, "ADMIN", "userName=bob&sort=status,asc").andExpect(jsonPath("$.totalElements").value(2));
        page(ADMIN, "ADMIN", "userName=alice&sort=nonsense").andExpect(status().isBadRequest());
    }

    @Test
    void nonNumericOrderIdIsBadRequest() throws Exception {
        page(ADMIN, "ADMIN", "orderId=abc").andExpect(status().isBadRequest());
        page(ALICE, "USER", "orderId=12abc").andExpect(status().isBadRequest());
    }

    @Test
    void noFiltersBehaveAsBefore() throws Exception {
        ok(ADMIN, "ADMIN", "page=0&size=5&sort=createdAt,desc")
                .andExpect(jsonPath("$.totalElements").value(7))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.content[*].id", contains(401, 400, 301, 200, 300)));
        ok(ALICE, "USER", "page=0&size=5&sort=createdAt,desc")
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.content[*].id", contains(301, 300, 12)))
                .andExpect(jsonPath("$.content[*].orderNumber", contains(3, 2, 1)));
        page(ADMIN, "ADMIN", "sort=nonsense").andExpect(status().isBadRequest());
    }
}
