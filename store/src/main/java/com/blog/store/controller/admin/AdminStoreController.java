package com.blog.store.controller.admin;

import com.blog.store.dto.request.CreateStoreRequest;
import com.blog.store.dto.request.UpdateStoreRequest;
import com.blog.store.dto.response.StoreResponse;
import com.blog.store.service.StoreService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/v1/stores")
@RequiredArgsConstructor
@Tag(name = "Admin - Stores", description = "Store management APIs for admins")
public class AdminStoreController {

    private final StoreService storeService;

    @PostMapping
    @Operation(summary = "Create a new store")
    public ResponseEntity<StoreResponse> createStore(@Valid @RequestBody CreateStoreRequest request) {
        StoreResponse response = storeService.createStore(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Get all stores")
    public ResponseEntity<List<StoreResponse>> getAllStores() {
        List<StoreResponse> stores = storeService.getAllStores();
        return ResponseEntity.ok(stores);
    }

    @GetMapping("/{storeId}")
    @Operation(summary = "Get a store by ID")
    public ResponseEntity<StoreResponse> getStore(@PathVariable UUID storeId) {
        StoreResponse store = storeService.getStore(storeId);
        return ResponseEntity.ok(store);
    }

    @PutMapping("/{storeId}")
    @Operation(summary = "Update a store")
    public ResponseEntity<StoreResponse> updateStore(
            @PathVariable UUID storeId,
            @Valid @RequestBody UpdateStoreRequest request) {
        StoreResponse response = storeService.updateStore(storeId, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{storeId}")
    @Operation(summary = "Delete a store")
    public ResponseEntity<Void> deleteStore(@PathVariable UUID storeId) {
        storeService.deleteStore(storeId);
        return ResponseEntity.noContent().build();
    }
}
