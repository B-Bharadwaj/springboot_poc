package com.example.order_poc.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

// Typed config: holds every "app.*" setting from application.yml.
// Binds keys under "app" to the record's fields at startup.
@ConfigurationProperties(prefix = "app")
public record AppProperties(String greeting, Jwt jwt, Reset reset, Orders orders, Stock stock) {

    // Nested "app.jwt.*" settings: signing secret and token lifetime.
    public record Jwt(String secret, long expirationMinutes) {
    }

    // Nested "app.reset.*" settings: link lifetime and frontend URL.
    public record Reset(long expirationMinutes, String baseUrl) {
    }

    // Nested "app.stock.*" settings: when a product counts as low.
    public record Stock(int lowThreshold) {
    }

    // Nested "app.orders.*" settings: ages that move an order on.
    public record Orders(long shippedAfterMinutes, long deliveredAfterMinutes, long checkIntervalSeconds) {

        // Startup check: runs when Spring binds the settings.
        public Orders {
            if (deliveredAfterMinutes <= shippedAfterMinutes) {
                throw new IllegalArgumentException(
                        "app.orders.delivered-after-minutes must be greater than app.orders.shipped-after-minutes");
            }
        }
    }
}
