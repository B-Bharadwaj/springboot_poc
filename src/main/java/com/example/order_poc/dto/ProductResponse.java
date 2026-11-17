package com.example.order_poc.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// DTO: product JSON; stock fields depend on who is asking.
// Lombok: generates getters.
@Getter
// Lombok: generates setters.
@Setter
// Lombok: empty constructor, needed by Jackson for JSON.
@NoArgsConstructor
// Lombok: constructor with all fields, in field order.
@AllArgsConstructor
public class ProductResponse {

    private Long id;
    private String name;
    private double price;
    private String description;

    @Schema(description = "IN_STOCK or OUT_OF_STOCK for guests; users and admins also see LOW_STOCK")
    private Availability availability;

    // Leaves the key out of the JSON when the value is null.
    @JsonInclude(JsonInclude.Include.NON_NULL)
    @Schema(description = "Exact units in stock; admins only", nullable = true)
    private Integer quantity;

    @JsonInclude(JsonInclude.Include.NON_NULL)
    @Schema(description = "Units left; logged-in users only, and only when LOW_STOCK", nullable = true)
    private Integer stockLeft;
}
