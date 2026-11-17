package com.example.order_poc;

import com.example.order_poc.model.Product;
import com.example.order_poc.repository.ProductRepository;
import com.example.order_poc.security.JwtService;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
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

// Who sees which stock fields, through the real security filters, on in-memory H2.
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:visibilitytest;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "app.stock.low-threshold=5"
})
class ProductVisibilityTests {

    private static final String PRODUCT_JSON =
            "{\"name\":\"Test\",\"price\":10.0,\"quantity\":1,\"description\":\"d\"}";

    private final DataSource dataSource;
    private final ProductRepository productRepository;
    private final JwtService jwtService;
    private final MockMvc mvc;
    private Long plenty;
    private Long low;
    private Long none;
    private Long atThreshold;

    // Tells JUnit to let Spring fill the constructor arguments.
    @Autowired
    ProductVisibilityTests(DataSource dataSource, ProductRepository productRepository, JwtService jwtService,
                           WebApplicationContext context,
                           // Picks the bean with this name: the security filter chain.
                           @Qualifier("springSecurityFilterChain") Filter securityFilters) {
        this.dataSource = dataSource;
        this.productRepository = productRepository;
        this.jwtService = jwtService;
        this.mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(securityFilters).build();
    }

    @BeforeEach
    void products() throws Exception {
        // Safety: stop at once if this is not the in-memory database.
        try (Connection connection = dataSource.getConnection()) {
            assertThat(connection.getMetaData().getURL()).startsWith("jdbc:h2:mem:visibilitytest");
        }
        productRepository.deleteAll();
        plenty = productRepository.save(new Product(null, "Plenty", 10.0, 20, "d")).getId();
        low = productRepository.save(new Product(null, "Low", 10.0, 4, "d")).getId();
        none = productRepository.save(new Product(null, "None", 10.0, 0, "d")).getId();
        atThreshold = productRepository.save(new Product(null, "AtFive", 10.0, 5, "d")).getId();
    }

    private ResultActions call(MockHttpServletRequestBuilder request, String role) throws Exception {
        if (role != null) {
            String token = jwtService.generateToken(role.toLowerCase() + "@example.test", role);
            request.header("Authorization", "Bearer " + token);
        }
        return mvc.perform(request);
    }

    private ResultActions product(Long id, String role) throws Exception {
        return call(get("/api/products/" + id), role).andExpect(status().isOk());
    }

    @Test
    void guestSeesNoNumbersAndNeverLowStock() throws Exception {
        for (Long id : new Long[]{plenty, low, atThreshold}) {
            product(id, null).andExpect(jsonPath("$.availability").value("IN_STOCK"))
                    .andExpect(jsonPath("$.quantity").doesNotExist())
                    .andExpect(jsonPath("$.stockLeft").doesNotExist());
        }
        product(none, null).andExpect(jsonPath("$.availability").value("OUT_OF_STOCK"))
                .andExpect(jsonPath("$.quantity").doesNotExist())
                .andExpect(jsonPath("$.stockLeft").doesNotExist());
        call(get("/api/products"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[*].quantity").isEmpty())
                .andExpect(jsonPath("$[*].stockLeft").isEmpty())
                .andExpect(jsonPath("$[?(@.availability == 'LOW_STOCK')]").isEmpty());
    }

    @Test
    void userGetsStockLeftOnlyForALowProduct() throws Exception {
        product(low, "USER").andExpect(jsonPath("$.availability").value("LOW_STOCK"))
                .andExpect(jsonPath("$.stockLeft").value(4))
                .andExpect(jsonPath("$.quantity").doesNotExist());
        for (Long id : new Long[]{plenty, atThreshold}) {
            product(id, "USER").andExpect(jsonPath("$.availability").value("IN_STOCK"))
                    .andExpect(jsonPath("$.stockLeft").doesNotExist())
                    .andExpect(jsonPath("$.quantity").doesNotExist());
        }
        product(none, "USER").andExpect(jsonPath("$.availability").value("OUT_OF_STOCK"))
                .andExpect(jsonPath("$.stockLeft").doesNotExist())
                .andExpect(jsonPath("$.quantity").doesNotExist());
    }

    @Test
    void adminAlwaysGetsQuantity() throws Exception {
        product(plenty, "ADMIN").andExpect(jsonPath("$.quantity").value(20))
                .andExpect(jsonPath("$.availability").value("IN_STOCK"));
        product(low, "ADMIN").andExpect(jsonPath("$.quantity").value(4))
                .andExpect(jsonPath("$.availability").value("LOW_STOCK"));
        product(none, "ADMIN").andExpect(jsonPath("$.quantity").value(0))
                .andExpect(jsonPath("$.availability").value("OUT_OF_STOCK"));
        product(atThreshold, "ADMIN").andExpect(jsonPath("$.quantity").value(5))
                .andExpect(jsonPath("$.availability").value("IN_STOCK"))
                .andExpect(jsonPath("$.stockLeft").doesNotExist());
    }

    @Test
    void searchCheapAndByIdArePublic() throws Exception {
        call(get("/api/products/search").param("name", "low"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("Low"))
                .andExpect(jsonPath("$[0].availability").value("IN_STOCK"));
        call(get("/api/products/cheap").param("maxPrice", "10"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4));
        product(plenty, null);
    }

    @Test
    void anInvalidTokenOnAPublicGetGivesTheGuestView() throws Exception {
        mvc.perform(get("/api/products/" + low).header("Authorization", "Bearer not-a-real-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.availability").value("IN_STOCK"))
                .andExpect(jsonPath("$.stockLeft").doesNotExist())
                .andExpect(jsonPath("$.quantity").doesNotExist());
    }

    @Test
    void productWritesNeedAnAdmin() throws Exception {
        call(post("/api/products").contentType(MediaType.APPLICATION_JSON).content(PRODUCT_JSON), null)
                .andExpect(status().isUnauthorized());
        call(put("/api/products/" + plenty).contentType(MediaType.APPLICATION_JSON).content(PRODUCT_JSON), null)
                .andExpect(status().isUnauthorized());
        call(delete("/api/products/" + plenty), null).andExpect(status().isUnauthorized());
        call(post("/api/products").contentType(MediaType.APPLICATION_JSON).content(PRODUCT_JSON), "USER")
                .andExpect(status().isForbidden());
        call(put("/api/products/" + plenty).contentType(MediaType.APPLICATION_JSON).content(PRODUCT_JSON), "USER")
                .andExpect(status().isForbidden());
        call(delete("/api/products/" + plenty), "USER").andExpect(status().isForbidden());
        call(post("/api/products").contentType(MediaType.APPLICATION_JSON).content(PRODUCT_JSON), "ADMIN")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.quantity").value(1))
                .andExpect(jsonPath("$.availability").value("LOW_STOCK"));
    }

    @Test
    void placingAnOrderWithoutATokenIs401() throws Exception {
        call(post("/api/orders").contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"productId\":" + plenty + ",\"quantity\":1}]}"), null)
                .andExpect(status().isUnauthorized());
    }
}
