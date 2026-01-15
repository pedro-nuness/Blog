package com.blog.store.controller.admin;

import com.blog.store.dto.request.CreateCategoryRequest;
import com.blog.store.dto.request.UpdateCategoryRequest;
import com.blog.store.dto.response.CategoryResponse;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.service.BlogService;
import com.blog.store.service.CategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/admin/v1/blogs/{blogSlug}/categories")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Admin - Categories", description = "Category management endpoints")
public class AdminCategoryController {

    private final CategoryService categoryService;
    private final BlogService blogService;

    @GetMapping
    @Operation(summary = "List categories", description = "Get all categories for a blog")
    public ResponseEntity<PageResponse<CategoryResponse>> getAllCategories(
            @PathVariable String blogSlug,
            @RequestParam(required = false) Boolean forPosts,
            @RequestParam(required = false) Boolean forProducts,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        return ResponseEntity.ok(categoryService.getAllCategories(blogId, forPosts, forProducts, page, size));
    }

    @GetMapping("/{categoryId}")
    @Operation(summary = "Get category", description = "Get a single category by ID")
    public ResponseEntity<CategoryResponse> getCategory(
            @PathVariable String blogSlug,
            @PathVariable UUID categoryId) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        return ResponseEntity.ok(categoryService.getCategoryById(blogId, categoryId));
    }

    @PostMapping
    @Operation(summary = "Create category", description = "Create a new category")
    public ResponseEntity<CategoryResponse> createCategory(
            @PathVariable String blogSlug,
            @Valid @RequestBody CreateCategoryRequest request) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(categoryService.createCategory(blogId, request));
    }

    @PutMapping("/{categoryId}")
    @Operation(summary = "Update category", description = "Update an existing category")
    public ResponseEntity<CategoryResponse> updateCategory(
            @PathVariable String blogSlug,
            @PathVariable UUID categoryId,
            @Valid @RequestBody UpdateCategoryRequest request) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        return ResponseEntity.ok(categoryService.updateCategory(blogId, categoryId, request));
    }

    @DeleteMapping("/{categoryId}")
    @Operation(summary = "Delete category", description = "Delete a category")
    public ResponseEntity<Void> deleteCategory(
            @PathVariable String blogSlug,
            @PathVariable UUID categoryId) {
        UUID blogId = blogService.getBlogBySlug(blogSlug).getId();
        categoryService.deleteCategory(blogId, categoryId);
        return ResponseEntity.noContent().build();
    }
}
