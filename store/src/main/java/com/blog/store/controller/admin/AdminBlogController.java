package com.blog.store.controller.admin;

import com.blog.store.dto.request.CreateBlogRequest;
import com.blog.store.dto.request.UpdateBlogRequest;
import com.blog.store.dto.response.BlogResponse;
import com.blog.store.service.BlogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/v1/blogs")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Admin - Blogs", description = "Blog management endpoints")
public class AdminBlogController {

    private final BlogService blogService;

    @PostMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Create blog", description = "Create a new blog (SUPER_ADMIN only)")
    public ResponseEntity<BlogResponse> createBlog(@Valid @RequestBody CreateBlogRequest request) {
        BlogResponse response = blogService.createBlog(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "List all blogs", description = "Get all blogs")
    public ResponseEntity<List<BlogResponse>> getAllBlogs() {
        return ResponseEntity.ok(blogService.getAllBlogs());
    }

    @GetMapping("/{slug}")
    @Operation(summary = "Get blog by slug", description = "Get blog details by slug")
    public ResponseEntity<BlogResponse> getBlogBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(blogService.getBlogBySlug(slug));
    }

    @PatchMapping("/{slug}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Update blog", description = "Update blog details (SUPER_ADMIN only)")
    public ResponseEntity<BlogResponse> updateBlog(
            @PathVariable String slug,
            @Valid @RequestBody UpdateBlogRequest request) {
        return ResponseEntity.ok(blogService.updateBlog(slug, request));
    }

    @PutMapping("/{slug}/theme")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Update theme config", description = "Update compiled theme configuration")
    public ResponseEntity<Void> updateThemeConfig(
            @PathVariable String slug,
            @RequestBody Map<String, Object> themeConfig) {
        blogService.updateThemeConfig(slug, themeConfig);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{slug}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Operation(summary = "Delete blog", description = "Delete a blog (SUPER_ADMIN only)")
    public ResponseEntity<Void> deleteBlog(@PathVariable String slug) {
        blogService.deleteBlog(slug);
        return ResponseEntity.noContent().build();
    }
}
