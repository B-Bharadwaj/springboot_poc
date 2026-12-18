package com.example.order_poc.config;

import com.example.order_poc.dto.Availability;
import com.example.order_poc.dto.ProductResponse;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.cache.RedisCacheConfiguration;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// The Redis cache settings on their own, no Redis needed: JSON values that read back, and the TTL.
class CacheConfigTests {

    private final RedisCacheConfiguration config = new CacheConfig().cacheConfiguration(Duration.ofMinutes(10));

    private Object roundTrip(Object value) {
        ByteBuffer bytes = config.getValueSerializationPair().write(value);
        return config.getValueSerializationPair().read(bytes);
    }

    @Test
    void aProductListIsStoredAsJsonAndReadsBackEqual() {
        // An ArrayList, like ProductService returns (a final JDK list type cannot be read back).
        List<ProductResponse> list = new ArrayList<>(List.of(
                new ProductResponse(1L, "Lamp", 10.5, "d", Availability.IN_STOCK, 7, null),
                new ProductResponse(2L, "Fan", 20.0, null, Availability.LOW_STOCK, null, 3)));

        ByteBuffer bytes = config.getValueSerializationPair().write(list);
        String json = StandardCharsets.UTF_8.decode(bytes.duplicate()).toString();
        assertThat(json).startsWith("[").contains("\"name\":\"Lamp\"");

        assertThat(config.getValueSerializationPair().read(bytes)).asInstanceOf(
                org.assertj.core.api.InstanceOfAssertFactories.LIST)
                .usingRecursiveComparison().isEqualTo(list);
    }

    @Test
    void oneProductReadsBackEqualAndKeepsHiddenFieldsHidden() {
        ProductResponse guest = new ProductResponse(3L, "Desk", 99.0, "d", Availability.IN_STOCK, null, null);

        assertThat(roundTrip(guest)).usingRecursiveComparison().isEqualTo(guest);
        ByteBuffer bytes = config.getValueSerializationPair().write(guest);
        assertThat(StandardCharsets.UTF_8.decode(bytes).toString())
                .doesNotContain("quantity").doesNotContain("stockLeft");
    }

    @Test
    void entriesExpireAfterTenMinutes() {
        assertThat(config.getTtlFunction().getTimeToLive("product", "x")).isEqualTo(Duration.ofMinutes(10));
    }
}
