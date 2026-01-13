package com.blog.store.controller.admin;

import com.blog.store.dto.request.CreateProductLinkRequest;
import com.blog.store.dto.request.CreateProductRequest;
import com.blog.store.dto.request.UpdateProductLinkRequest;
import com.blog.store.dto.request.UpdateProductRequest;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.dto.response.ProductLinkResponse;
import com.blog.store.dto.response.ProductResponse;
import com.blog.store.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/v1/blogs/{blogSlug}")
@RequiredArgsConstructor
@Tag(name = "Admin Products", description = "Product management endpoints")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
public class AdminProductController {

    private final ProductService productService;

    // ==================== Product CRUD ====================

    @PostMapping("/products")
    @Operation(summary = "Create a new product")
    public ResponseEntity<ProductResponse> createProduct(
            @PathVariable String blogSlug,
            @Valid @RequestBody CreateProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(productService.createProduct(blogSlug, request));
    }

    @GetMapping("/products")
    @Operation(summary = "Get all products for a blog")
    public ResponseEntity<PageResponse<ProductResponse>> getProducts(
            @PathVariable String blogSlug,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "false") boolean activeOnly,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(productService.getProducts(blogSlug, page, size, activeOnly, search));
    }

    @GetMapping("/products/{productId}")
    @Operation(summary = "Get a product by ID")
    public ResponseEntity<ProductResponse> getProduct(
            @PathVariable String blogSlug,
            @PathVariable UUID productId) {
        return ResponseEntity.ok(productService.getProduct(blogSlug, productId));
    }

    @PutMapping("/products/{productId}")
    @Operation(summary = "Update a product")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable String blogSlug,
            @PathVariable UUID productId,
            @Valid @RequestBody UpdateProductRequest request) {
        return ResponseEntity.ok(productService.updateProduct(blogSlug, productId, request));
    }

    @DeleteMapping("/products/{productId}")
    @Operation(summary = "Delete a product")
    public ResponseEntity<Void> deleteProduct(
            @PathVariable String blogSlug,
            @PathVariable UUID productId) {
        productService.deleteProduct(blogSlug, productId);
        return ResponseEntity.noContent().build();
    }

    // ==================== Product Links ====================

    @PostMapping("/products/{productId}/links")
    @Operation(summary = "Add a link to a product")
    public ResponseEntity<ProductLinkResponse> addLinkToProduct(
            @PathVariable String blogSlug,
            @PathVariable UUID productId,
            @Valid @RequestBody CreateProductLinkRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(productService.addLinkToProduct(blogSlug, productId, request));
    }

    @GetMapping("/products/{productId}/links")
    @Operation(summary = "Get all links for a product")
    public ResponseEntity<List<ProductLinkResponse>> getProductLinks(
            @PathVariable String blogSlug,
            @PathVariable UUID productId) {
        return ResponseEntity.ok(productService.getProductLinks(blogSlug, productId));
    }

    @PutMapping("/products/{productId}/links/{linkId}")
    @Operation(summary = "Update a product link")
    public ResponseEntity<ProductLinkResponse> updateProductLink(
            @PathVariable String blogSlug,
            @PathVariable UUID productId,
            @PathVariable UUID linkId,
            @Valid @RequestBody UpdateProductLinkRequest request) {
        return ResponseEntity.ok(productService.updateProductLink(blogSlug, productId, linkId, request));
    }

    @DeleteMapping("/products/{productId}/links/{linkId}")
    @Operation(summary = "Remove a link from a product")
    public ResponseEntity<Void> removeProductLink(
            @PathVariable String blogSlug,
            @PathVariable UUID productId,
            @PathVariable UUID linkId) {
        productService.removeProductLink(blogSlug, productId, linkId);
        return ResponseEntity.noContent().build();
    }
}
