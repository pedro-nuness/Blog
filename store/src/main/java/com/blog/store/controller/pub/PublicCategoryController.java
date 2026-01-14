package com.blog.store.controller.pub;

import com.blog.store.dto.response.CategoryResponse;
import com.blog.store.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/blogs/{blogSlug}/categories")
@RequiredArgsConstructor
public class PublicCategoryController {

    private final CategoryService categoryService;

    @GetMapping
    public ResponseEntity<List<CategoryResponse>> getCategories(@PathVariable String blogSlug) {
        return ResponseEntity.ok(categoryService.getActiveCategories(blogSlug));
    }

    @GetMapping("/featured")
    public ResponseEntity<List<CategoryResponse>> getFeaturedCategories(@PathVariable String blogSlug) {
        return ResponseEntity.ok(categoryService.getFeaturedCategories(blogSlug));
    }

    @GetMapping("/popular")
    public ResponseEntity<List<CategoryResponse>> getPopularCategories(
            @PathVariable String blogSlug,
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(categoryService.getPopularCategories(blogSlug, limit));
    }

    @GetMapping("/{slug}")
    public ResponseEntity<CategoryResponse> getCategoryBySlug(
            @PathVariable String blogSlug,
            @PathVariable String slug) {
        return ResponseEntity.ok(categoryService.getCategoryBySlug(blogSlug, slug));
    }
}
