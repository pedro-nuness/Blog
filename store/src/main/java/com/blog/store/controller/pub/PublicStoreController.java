package com.blog.store.controller.pub;

import com.blog.store.dto.response.StoreResponse;
import com.blog.store.service.ProductService;
import com.blog.store.service.StoreService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/public/v1/stores")
@RequiredArgsConstructor
@Tag(name = "Public - Stores", description = "Public store APIs")
public class PublicStoreController {

    private final StoreService storeService;
    private final ProductService productService;

    @GetMapping
    @Operation(summary = "Get all active stores")
    public ResponseEntity<List<StoreResponse>> getActiveStores() {
        List<StoreResponse> stores = storeService.getActiveStores();
        return ResponseEntity.ok(stores);
    }

    @GetMapping("/{slug}")
    @Operation(summary = "Get a store by slug")
    public ResponseEntity<StoreResponse> getStoreBySlug(@PathVariable String slug) {
        StoreResponse store = storeService.getStoreBySlug(slug);
        return ResponseEntity.ok(store);
    }

    @PostMapping("/links/{linkId}/click")
    @Operation(summary = "Track click on a product link")
    public ResponseEntity<Void> trackClick(@PathVariable UUID linkId) {
        productService.incrementLinkClickCount(linkId);
        return ResponseEntity.ok().build();
    }
}
