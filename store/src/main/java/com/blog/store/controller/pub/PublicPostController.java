package com.blog.store.controller.pub;

import com.blog.store.dto.response.PageResponse;
import com.blog.store.dto.response.PostResponse;
import com.blog.store.dto.response.PostSummaryResponse;
import com.blog.store.service.PostService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/public/v1/posts")
@RequiredArgsConstructor
@Tag(name = "Public - Posts", description = "Public endpoints for reading posts")
public class PublicPostController {

    private final PostService postService;

    @GetMapping("/{blogSlug}")
    @Operation(summary = "Get published posts", 
               description = "Returns a paginated list of published posts for a blog")
    public ResponseEntity<PageResponse<PostSummaryResponse>> getPosts(
            @Parameter(description = "Blog slug identifier") @PathVariable String blogSlug,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        
        PageResponse<PostSummaryResponse> posts = postService.getPublishedPosts(blogSlug, page, size);
        return ResponseEntity.ok()
                .header("Cache-Control", "public, max-age=3600")
                .body(posts);
    }

    @GetMapping("/{blogSlug}/search")
    @Operation(summary = "Search published posts", 
               description = "Search posts by query and/or filter by category")
    public ResponseEntity<PageResponse<PostSummaryResponse>> searchPosts(
            @Parameter(description = "Blog slug identifier") @PathVariable String blogSlug,
            @Parameter(description = "Search query") @RequestParam(required = false) String q,
            @Parameter(description = "Category ID filter") @RequestParam(required = false) UUID categoryId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        
        PageResponse<PostSummaryResponse> posts = postService.searchPublishedPosts(blogSlug, q, categoryId, page, size);
        return ResponseEntity.ok()
                .header("Cache-Control", "public, max-age=300")
                .body(posts);
    }

    @GetMapping("/{blogSlug}/{postSlug}")
    @Operation(summary = "Get single post", 
               description = "Returns full content of a published post")
    public ResponseEntity<PostResponse> getPost(
            @Parameter(description = "Blog slug identifier") @PathVariable String blogSlug,
            @Parameter(description = "Post slug identifier") @PathVariable String postSlug) {
        
        PostResponse post = postService.getPublishedPost(blogSlug, postSlug);
        return ResponseEntity.ok()
                .header("Cache-Control", "public, max-age=3600")
                .body(post);
    }
}
