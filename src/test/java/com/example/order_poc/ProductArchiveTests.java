package com.example.order_poc;

import com.example.order_poc.model.Product;
import com.example.order_poc.model.User;
import com.example.order_poc.repository.OrderRepository;
import com.example.order_poc.repository.ProductRepository;
import com.example.order_poc.repository.UserRepository;
import com.example.order_poc.security.JwtService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import javax.sql.DataSource;
import java.sql.Connection;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Archiving (soft delete) of products on in-memory H2, built by the real Flyway migrations.
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:archivetest;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "app.orders.check-interval-seconds=3600"
})
class ProductArchiveTests {

    private static final String USER_EMAIL = "archive-user@example.test";
    private static final String PRODUCT_JSON =
            "{\"name\":\"Changed\",\"price\":10.0,\"quantity\":1,\"description\":\"d\"}";

    private final DataSource dataSource;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final JdbcTemplate jdbc;
    private final JwtService jwtService;
    private final MockMvc mvc;
    private Long keep;
    private Long gone;

    // Tells JUnit to let Spring fill the constructor arguments.
    @Autowired
    ProductArchiveTests(DataSource dataSource, ProductRepository productRepository,
                        OrderRepository orderRepository, UserRepository userRepository, JwtService jwtService,
                        WebApplicationContext context,
                        // Picks the bean with this name: the security filter chain.
                        @Qualifier("springSecurityFilterChain") Filter securityFilters) {
        this.dataSource = dataSource;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.jdbc = new JdbcTemplate(dataSource);
        this.jwtService = jwtService;
        this.mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(securityFilters).build();
    }

    @BeforeEach
    void freshData() throws Exception {
        // Safety: stop at once if this is not the in-memory database.
        try (Connection connection = dataSource.getConnection()) {
            assertThat(connection.getMetaData().getURL()).startsWith("jdbc:h2:mem:archivetest");
        }
        orderRepository.deleteAll();
        productRepository.deleteAll();
        userRepository.deleteAll();
        User user = new User();
        user.setName("Archive User");
        user.setEmail(USER_EMAIL);
        userRepository.save(user);
        keep = productRepository.save(new Product(null, "Keeper Lamp", 10.0, 50, "d")).getId();
        gone = productRepository.save(new Product(null, "Goner Lamp", 20.0, 50, "d")).getId();
    }

    private ResultActions call(MockHttpServletRequestBuilder request, String role) throws Exception {
        if (role != null) {
            String email = role.equals("USER") ? USER_EMAIL : "admin@example.test";
            request.header("Authorization", "Bearer " + jwtService.generateToken(email, role));
        }
        return mvc.perform(request);
    }

    private void archive(Long id) throws Exception {
        call(delete("/api/products/" + id), "ADMIN").andExpect(status().isNoContent());
    }

    private ResultActions order(String role, Long... productIds) throws Exception {
        StringBuilder lines = new StringBuilder();
        for (Long id : productIds) {
            lines.append(lines.length() == 0 ? "" : ",").append("{\"productId\":").append(id).append(",\"quantity\":2}");
        }
        return call(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[" + lines + "]}"), role);
    }

    @Test
    void anArchivedProductIsHiddenFromListSearchPriceFilterAndById() throws Exception {
        archive(gone);

        call(get("/api/products"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Keeper Lamp"));
        call(get("/api/products/search").param("name", "lamp"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Keeper Lamp"));
        call(get("/api/products/search").param("name", "  "), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        call(get("/api/products/cheap").param("maxPrice", "20"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].name").value("Keeper Lamp"));
        call(get("/api/products/" + gone), null).andExpect(status().isNotFound());
        call(put("/api/products/" + gone).contentType(MediaType.APPLICATION_JSON).content(PRODUCT_JSON), "ADMIN")
                .andExpect(status().isNotFound());
    }

    @Test
    void theRowStaysWithActiveFalseAndOtherProductsStayActive() throws Exception {
        archive(gone);

        assertThat(jdbc.queryForObject("SELECT active FROM products WHERE id = ?", Boolean.class, gone)).isFalse();
        assertThat(jdbc.queryForObject("SELECT active FROM products WHERE id = ?", Boolean.class, keep)).isTrue();
        assertThat(productRepository.findById(gone)).isPresent();
    }

    @Test
    void deletingAnUnknownOrAlreadyArchivedProductIs404() throws Exception {
        call(delete("/api/products/999999"), "ADMIN").andExpect(status().isNotFound());
        archive(gone);
        call(delete("/api/products/" + gone), "ADMIN").andExpect(status().isNotFound());
    }

    @Test
    void deleteNeedsAnAdmin() throws Exception {
        call(delete("/api/products/" + gone), "USER").andExpect(status().isForbidden());
        call(delete("/api/products/" + gone), null).andExpect(status().isUnauthorized());
        assertThat(jdbc.queryForObject("SELECT active FROM products WHERE id = ?", Boolean.class, gone)).isTrue();
    }

    @Test
    void orderingAnArchivedProductIs404AndChangesNoStock() throws Exception {
        archive(gone);

        // The active product comes first, so its stock is changed before the failure and must roll back.
        order("USER", keep, gone).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Product is no longer available"));

        assertThat(productRepository.findById(keep).orElseThrow().getQuantity()).isEqualTo(50);
        assertThat(productRepository.findById(gone).orElseThrow().getQuantity()).isEqualTo(50);
        assertThat(orderRepository.count()).isZero();
        assertThat(userRepository.findByEmail(USER_EMAIL).orElseThrow().getOrderCounter()).isZero();
    }

    @Test
    void anOldOrderStillShowsTheArchivedProduct() throws Exception {
        order("USER", keep, gone).andExpect(status().isCreated());
        archive(gone);

        call(get("/api/orders/page"), "USER").andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].items.length()").value(2))
                .andExpect(jsonPath("$.content[0].items[?(@.productName == 'Goner Lamp')].unitPrice").value(20.0))
                .andExpect(jsonPath("$.content[0].items[?(@.productName == 'Keeper Lamp')].unitPrice").value(10.0));
    }
}
