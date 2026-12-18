package com.example.order_poc.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.cache.autoconfigure.RedisCacheManagerBuilderCustomizer;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.serializer.GenericJacksonJsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext.SerializationPair;
import tools.jackson.databind.jsontype.BasicPolymorphicTypeValidator;

import java.time.Duration;

// Config class: caching is on, values are stored as JSON, entries expire after the TTL.
@Configuration
// Turns on @Cacheable and @CacheEvict.
@EnableCaching
public class CacheConfig {

    // Redis cache settings: JSON values (not Java serialization) and the TTL from application.yml.
    @Bean
    RedisCacheConfiguration cacheConfiguration(
            // Reads one property value; falls back to 10 minutes.
            @Value("${spring.cache.redis.time-to-live:10m}") Duration timeToLive) {
        // JSON keeps the class name, so it can be read back; only our DTOs and java.util are allowed.
        var allowed = BasicPolymorphicTypeValidator.builder()
                .allowIfSubType("com.example.order_poc.dto.")
                .allowIfSubType("java.util.")
                .build();
        var json = GenericJacksonJsonRedisSerializer.builder().enableDefaultTyping(allowed).build();
        return RedisCacheConfiguration.defaultCacheConfig()
                .entryTtl(timeToLive)
                .serializeValuesWith(SerializationPair.fromSerializer(json));
    }

    // An evict inside a transaction (placeOrder) waits for the commit, so nobody re-caches old stock.
    @Bean
    RedisCacheManagerBuilderCustomizer transactionAwareCaches() {
        return RedisCacheManager.RedisCacheManagerBuilder::transactionAware;
    }
}
