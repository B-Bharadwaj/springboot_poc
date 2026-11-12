package com.example.order_poc.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

// Typed config: holds every "app.*" setting from application.yml.
// Binds keys under "app" to the record's fields at startup.
@ConfigurationProperties(prefix = "app")
public record AppProperties(String greeting, Jwt jwt, Reset reset) {

    // Nested "app.jwt.*" settings: signing secret and token lifetime.
    public record Jwt(String secret, long expirationMinutes) {
    }

    // Nested "app.reset.*" settings: link lifetime and frontend URL.
    public record Reset(long expirationMinutes, String baseUrl) {
    }
}
