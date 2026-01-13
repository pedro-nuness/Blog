package com.blog.store.controller.admin;

import com.blog.store.domain.entity.User;
import com.blog.store.dto.request.AddProductToPostRequest;
import com.blog.store.dto.request.CreatePostRequest;
import com.blog.store.dto.request.UpdatePostRequest;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.dto.response.PostProductResponse;
import com.blog.store.dto.response.PostResponse;
import com.blog.store.service.PostService;
import com.blog.store.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/v1/blogs/{blogSlug}/posts")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Admin - Posts", description = "Post management endpoints")
public class AdminPostController {

    private final PostService postService;
    private final ProductService productService;

    @PostMapping
    @Operation(summary = "Create post", description = "Create a new post in a blog")
    public ResponseEntity<PostResponse> createPost(
            @PathVariable String blogSlug,
            @Valid @RequestBody CreatePostRequest request,
            @AuthenticationPrincipal User author) {
        PostResponse response = postService.createPost(blogSlug, request, author);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "List posts", description = "Get all posts for a blog (including drafts)")
    public ResponseEntity<PageResponse<PostResponse>> getPosts(
            @PathVariable String blogSlug,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(postService.getPostsForAdmin(blogSlug, page, size));
    }

    @GetMapping("/{postSlug}")
    @Operation(summary = "Get post", description = "Get a post by slug (including drafts)")
    public ResponseEntity<PostResponse> getPost(
            @PathVariable String blogSlug,
            @PathVariable String postSlug) {
        return ResponseEntity.ok(postService.getPostForAdmin(blogSlug, postSlug));
    }

    @PatchMapping("/{postSlug}")
    @Operation(summary = "Update post", description = "Update an existing post")
    public ResponseEntity<PostResponse> updatePost(
            @PathVariable String blogSlug,
            @PathVariable String postSlug,
            @Valid @RequestBody UpdatePostRequest request) {
        return ResponseEntity.ok(postService.updatePost(blogSlug, postSlug, request));
    }

    @PostMapping("/{postSlug}/publish")
    @Operation(summary = "Publish post", description = "Publish a draft post immediately")
    public ResponseEntity<PostResponse> publishPost(
            @PathVariable String blogSlug,
            @PathVariable String postSlug) {
        return ResponseEntity.ok(postService.publishPost(blogSlug, postSlug));
    }

    @DeleteMapping("/{postSlug}")
    @Operation(summary = "Delete post", description = "Delete a post")
    public ResponseEntity<Void> deletePost(
            @PathVariable String blogSlug,
            @PathVariable String postSlug) {
        postService.deletePost(blogSlug, postSlug);
        return ResponseEntity.noContent().build();
    }

    // ==================== Post Products ====================

    @GetMapping("/{postSlug}/products")
    @Operation(summary = "Get post products", description = "Get all products linked to a post")
    public ResponseEntity<List<PostProductResponse>> getPostProducts(
            @PathVariable String blogSlug,
            @PathVariable String postSlug) {
        return ResponseEntity.ok(productService.getPostProducts(blogSlug, postSlug));
    }

    @PostMapping("/{postSlug}/products")
    @Operation(summary = "Add product to post", description = "Link a product to a post")
    public ResponseEntity<PostProductResponse> addProductToPost(
            @PathVariable String blogSlug,
            @PathVariable String postSlug,
            @Valid @RequestBody AddProductToPostRequest request) {
        PostProductResponse response = productService.addProductToPost(blogSlug, postSlug, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PatchMapping("/{postSlug}/products/{productId}")
    @Operation(summary = "Update post product", description = "Update a product link in a post")
    public ResponseEntity<PostProductResponse> updatePostProduct(
            @PathVariable String blogSlug,
            @PathVariable String postSlug,
            @PathVariable UUID productId,
            @Valid @RequestBody AddProductToPostRequest request) {
        return ResponseEntity.ok(productService.updatePostProduct(blogSlug, postSlug, productId, request));
    }

    @DeleteMapping("/{postSlug}/products/{productId}")
    @Operation(summary = "Remove product from post", description = "Remove a product link from a post")
    public ResponseEntity<Void> removeProductFromPost(
            @PathVariable String blogSlug,
            @PathVariable String postSlug,
            @PathVariable UUID productId) {
        productService.removeProductFromPost(blogSlug, postSlug, productId);
        return ResponseEntity.noContent().build();
    }
}
