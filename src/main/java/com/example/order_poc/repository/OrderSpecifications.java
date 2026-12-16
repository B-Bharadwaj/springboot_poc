package com.example.order_poc.repository;

import com.example.order_poc.model.Order;
import org.springframework.data.jpa.domain.Specification;

import java.util.Locale;

// Reusable WHERE pieces for order searches; the service combines them.
public final class OrderSpecifications {

    private static final char ESCAPE = '\\';

    private OrderSpecifications() {
    }

    // Orders of the user with this login email.
    public static Specification<Order> ownedBy(String email) {
        return (root, query, cb) -> cb.equal(root.get("user").get("email"), email);
    }

    // Exact match on orders.id.
    public static Specification<Order> hasId(Long orderId) {
        return (root, query, cb) -> cb.equal(root.get("id"), orderId);
    }

    // User's name contains the text, any case; % and _ are literal.
    public static Specification<Order> userNameContains(String text) {
        String pattern = "%" + escapeLike(text.toLowerCase(Locale.ROOT)) + "%";
        return (root, query, cb) -> cb.like(cb.lower(root.get("user").get("name")), pattern, ESCAPE);
    }

    private static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
