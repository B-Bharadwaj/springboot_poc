package com.example.order_poc.controller;

import com.example.order_poc.dto.ProductRequest;
import com.example.order_poc.dto.ProductResponse;
import com.example.order_poc.service.ProductService;
import com.example.order_poc.dto.ErrorResponse;
import com.example.order_poc.security.Viewer;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Controller layer: product CRUD endpoints; calls the product service.
// Handles HTTP; return values become the response body.
@RestController
// All endpoints here start with /api/products.
@RequestMapping("/api/products")
// Swagger UI groups these endpoints under "Products".
@Tag(name = "Products", description = "Browse products publicly; admins create, update and delete")
public class ProductController {

    private final ProductService productService;

    // Spring passes in the ProductService (constructor injection).
    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    // Maps GET /api/products; public, the token only changes the view.
    // One-line description shown next to the endpoint.
    @Operation(summary = "List all products (public)",
            description = "Guests see availability only; users also see stockLeft when low; admins see quantity")
    @GetMapping
    public ResponseEntity<List<ProductResponse>> getAll(Authentication authentication) {
        return ResponseEntity.ok(productService.getAll(Viewer.from(authentication)));
    }

    // GET /search?name=...; 200, or 400 if name is missing.
    // @RequestParam reads ?name= from the URL; required by default.
    @Operation(summary = "Search products whose name contains the text, any case (public)",
            description = "Stock fields depend on the caller, as for the product list")
    // No content given: springdoc uses the return type.
    @ApiResponse(responseCode = "200", description = "Products whose name contains the text; all products if it is blank")
    @ApiResponse(responseCode = "400", description = "name parameter is missing",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/search")
    public ResponseEntity<List<ProductResponse>> searchByName(@RequestParam String name,
                                                              Authentication authentication) {
        return ResponseEntity.ok(productService.searchByName(name, Viewer.from(authentication)));
    }

    // GET /cheap?maxPrice=...; 200, or 400 if not a number.
    @Operation(summary = "List products priced up to maxPrice, inclusive (public)",
            description = "Stock fields depend on the caller, as for the product list")
    @ApiResponse(responseCode = "200", description = "Products with price up to and including maxPrice")
    @ApiResponse(responseCode = "400", description = "maxPrice is missing or not a number",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/cheap")
    public ResponseEntity<List<ProductResponse>> findUpToPrice(@RequestParam double maxPrice,
                                                               Authentication authentication) {
        return ResponseEntity.ok(productService.findUpToPrice(maxPrice, Viewer.from(authentication)));
    }

    // GET /{id}: 200, or 404 if the product doesn't exist.
    // @PathVariable takes {id} from the URL path.
    @Operation(summary = "Get a product by id (public)",
            description = "Stock fields depend on the caller, as for the product list")
    // Documents a possible status and its response body.
    @ApiResponse(responseCode = "200", description = "Product found; quantity and stockLeft only when allowed",
            content = @Content(schema = @Schema(implementation = ProductResponse.class)))
    @ApiResponse(responseCode = "400", description = "Id is not a number",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "Product not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> getById(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(productService.getById(id, Viewer.from(authentication)));
    }

    // Maps POST; @RequestBody turns the JSON into a ProductRequest.
    // @Valid checks the DTO's rules first; failure returns 400.
    @Operation(summary = "Create a product (admin)")
    // Swagger sends the bearer token for this endpoint.
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponse(responseCode = "201", description = "Product created; admin view with quantity",
            content = @Content(schema = @Schema(implementation = ProductResponse.class)))
    @ApiResponse(responseCode = "400", description = "Validation failed or malformed JSON",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "403", description = "Admin role required",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    // Runs only if the caller has ROLE_ADMIN; else 403.
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<ProductResponse> create(@Valid @RequestBody ProductRequest request) {
        // 201 Created with the new product.
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.create(request));
    }

    // Maps PUT /{id}: 200, or 404 if not found.
    @Operation(summary = "Update a product (admin)")
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponse(responseCode = "200", description = "Product updated; admin view with quantity",
            content = @Content(schema = @Schema(implementation = ProductResponse.class)))
    @ApiResponse(responseCode = "400", description = "Validation failed or malformed JSON",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "Product not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "403", description = "Admin role required",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<ProductResponse> update(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return ResponseEntity.ok(productService.update(id, request));
    }

    // Maps DELETE /{id}: 404 if not found.
    @Operation(summary = "Delete a product (admin)")
    @SecurityRequirement(name = "bearerAuth")
    @ApiResponse(responseCode = "204", description = "Product deleted")
    @ApiResponse(responseCode = "400", description = "Id is not a number",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "404", description = "Product not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "409", description = "Product is used in orders",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @ApiResponse(responseCode = "403", description = "Admin role required",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        productService.delete(id);
        // 204 No Content: success, empty body.
        return ResponseEntity.noContent().build();
    }
}
