package com.example.order_poc;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// V6 on its own in-memory H2 database: numbers existing orders per user, and works with no orders.
class OrderNumberMigrationTests {

    private Flyway flyway(String url, String target) {
        return Flyway.configure().dataSource(url, "sa", "").target(target).load();
    }

    private List<String> query(Connection c, String sql) throws Exception {
        List<String> rows = new ArrayList<>();
        try (Statement s = c.createStatement(); ResultSet rs = s.executeQuery(sql)) {
            while (rs.next()) rows.add(rs.getString(1));
        }
        return rows;
    }

    @Test
    void numbersExistingOrdersPerUserInCreationOrder() throws Exception {
        String url = "jdbc:h2:mem:migwith;DB_CLOSE_DELAY=-1";
        flyway(url, "5").migrate();
        try (Connection c = DriverManager.getConnection(url, "sa", ""); Statement s = c.createStatement()) {
            s.execute("INSERT INTO users (name, email) VALUES ('a', 'a@example.test'), ('b', 'b@example.test'), ('c', 'c@example.test')");
            // Inserted out of creation order, with one timestamp tie (ids 4 and 5).
            s.execute("INSERT INTO orders (user_id, status, created_at) VALUES "
                    + "(1, 'DELIVERED', TIMESTAMP '2026-01-03 10:00:00'),"
                    + "(2, 'DELIVERED', TIMESTAMP '2026-01-01 10:00:00'),"
                    + "(1, 'DELIVERED', TIMESTAMP '2026-01-01 10:00:00'),"
                    + "(1, 'PLACED', TIMESTAMP '2026-01-02 10:00:00'),"
                    + "(1, 'PLACED', TIMESTAMP '2026-01-02 10:00:00')");
            flyway(url, "latest").migrate();

            assertThat(query(c, "SELECT id || ':' || order_number FROM orders ORDER BY id"))
                    .containsExactly("1:4", "2:1", "3:1", "4:2", "5:3");
            assertThat(query(c, "SELECT name || ':' || order_counter FROM users ORDER BY id"))
                    .containsExactly("a:4", "b:1", "c:0");
            // The unique key on (user_id, order_number) is in place.
            assertThatThrownBy(() -> s.execute("INSERT INTO orders (user_id, status, created_at, order_number) "
                    + "VALUES (1, 'PLACED', CURRENT_TIMESTAMP, 4)")).hasMessageContaining("UQ_ORDERS_USER_ORDER_NUMBER");
        }
    }

    @Test
    void productsFromBeforeV7AreActive() throws Exception {
        String url = "jdbc:h2:mem:migactive;DB_CLOSE_DELAY=-1";
        flyway(url, "6").migrate();
        try (Connection c = DriverManager.getConnection(url, "sa", ""); Statement s = c.createStatement()) {
            s.execute("INSERT INTO products (name, price, quantity) VALUES ('old', 1.0, 1)");
            flyway(url, "latest").migrate();
            assertThat(query(c, "SELECT active FROM products WHERE name = 'old'")).containsExactly("TRUE");
        }
    }

    @Test
    void worksWhenThereAreNoOrdersOrUsers() throws Exception {
        String url = "jdbc:h2:mem:migempty;DB_CLOSE_DELAY=-1";
        flyway(url, "latest").migrate();
        try (Connection c = DriverManager.getConnection(url, "sa", "")) {
            assertThat(query(c, "SELECT COUNT(*) FROM orders")).containsExactly("0");
            assertThat(query(c, "SELECT COUNT(*) FROM users")).containsExactly("0");
        }
    }
}
