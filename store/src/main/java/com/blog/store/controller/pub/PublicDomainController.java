package com.blog.store.controller.pub;

import com.blog.store.dto.response.BlogConfigResponse;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.dto.response.PostResponse;
import com.blog.store.dto.response.PostSummaryResponse;
import com.blog.store.service.BlogDomainResolver;
import com.blog.store.service.BlogService;
import com.blog.store.service.PostService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/**
 * Public API endpoints that resolve the blog automatically from the domain.
 * Uses the X-Blog-Domain header (set by Nginx) or Host header to determine the blog.
 */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Public API (Domain-based)", description = "Public endpoints that auto-resolve blog from domain")
public class PublicDomainController {

    private final PostService postService;
    private final BlogService blogService;
    private final BlogDomainResolver blogDomainResolver;

    /**
     * Get current blog config based on the domain.
     * Returns BlogConfigResponse with merged variables for theming.
     */
    @GetMapping("/blog")
    @Operation(summary = "Get blog config", description = "Returns blog configuration with variables based on the request domain")
    public ResponseEntity<BlogConfigResponse> getBlog(
            @RequestHeader(value = "X-Blog-Domain", required = false) String blogDomain,
            @RequestHeader(value = "Host", required = false) String host) {
        
        String domain = resolveDomain(blogDomain, host);
        String blogSlug = blogDomainResolver.getSlugFromDomain(domain, null);
        
        if (blogSlug == null) {
            log.warn("No blog found for domain: {}", domain);
            return ResponseEntity.notFound().build();
        }
        
        // Use getBlogConfig to get BlogConfigResponse with merged variables
        BlogConfigResponse config = blogService.getBlogConfig(blogSlug);
        return ResponseEntity.ok()
                .header("Cache-Control", "public, max-age=3600")
                .body(config);
    }

    /**
     * Get published posts for the current domain's blog.
     */
    @GetMapping("/posts")
    @Operation(summary = "Get posts", description = "Returns published posts for the blog associated with this domain")
    public ResponseEntity<PageResponse<PostSummaryResponse>> getPosts(
            @RequestHeader(value = "X-Blog-Domain", required = false) String blogDomain,
            @RequestHeader(value = "Host", required = false) String host,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        
        String domain = resolveDomain(blogDomain, host);
        String blogSlug = blogDomainResolver.getSlugFromDomain(domain, null);
        
        if (blogSlug == null) {
            log.warn("No blog found for domain: {}", domain);
            return ResponseEntity.notFound().build();
        }
        
        PageResponse<PostSummaryResponse> posts = postService.getPublishedPosts(blogSlug, page, size);
        return ResponseEntity.ok()
                .header("Cache-Control", "public, max-age=300")
                .body(posts);
    }

    /**
     * Search posts in the current domain's blog.
     */
    @GetMapping("/posts/search")
    @Operation(summary = "Search posts", description = "Search posts by query and/or filter by category")
    public ResponseEntity<PageResponse<PostSummaryResponse>> searchPosts(
            @RequestHeader(value = "X-Blog-Domain", required = false) String blogDomain,
            @RequestHeader(value = "Host", required = false) String host,
            @Parameter(description = "Search query") @RequestParam(required = false) String q,
            @Parameter(description = "Category ID filter") @RequestParam(required = false) UUID categoryId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        
        String domain = resolveDomain(blogDomain, host);
        String blogSlug = blogDomainResolver.getSlugFromDomain(domain, null);
        
        if (blogSlug == null) {
            return ResponseEntity.notFound().build();
        }
        
        PageResponse<PostSummaryResponse> posts = postService.searchPublishedPosts(blogSlug, q, categoryId, page, size);
        return ResponseEntity.ok()
                .header("Cache-Control", "public, max-age=300")
                .body(posts);
    }

    /**
     * Get a single post by slug.
     */
    @GetMapping("/posts/{postSlug}")
    @Operation(summary = "Get post", description = "Returns full content of a published post")
    public ResponseEntity<PostResponse> getPost(
            @RequestHeader(value = "X-Blog-Domain", required = false) String blogDomain,
            @RequestHeader(value = "Host", required = false) String host,
            @Parameter(description = "Post slug identifier") @PathVariable String postSlug) {
        
        String domain = resolveDomain(blogDomain, host);
        String blogSlug = blogDomainResolver.getSlugFromDomain(domain, null);
        
        if (blogSlug == null) {
            return ResponseEntity.notFound().build();
        }
        
        PostResponse post = postService.getPublishedPost(blogSlug, postSlug);
        return ResponseEntity.ok()
                .header("Cache-Control", "public, max-age=3600")
                .body(post);
    }

    /**
     * Get featured posts for the homepage.
     */
    @GetMapping("/posts/featured")
    @Operation(summary = "Get featured posts", description = "Returns featured posts for the blog")
    public ResponseEntity<PageResponse<PostSummaryResponse>> getFeaturedPosts(
            @RequestHeader(value = "X-Blog-Domain", required = false) String blogDomain,
            @RequestHeader(value = "Host", required = false) String host,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size) {
        
        String domain = resolveDomain(blogDomain, host);
        String blogSlug = blogDomainResolver.getSlugFromDomain(domain, null);
        
        if (blogSlug == null) {
            return ResponseEntity.notFound().build();
        }
        
        PageResponse<PostSummaryResponse> posts = postService.getFeaturedPosts(blogSlug, page, size);
        return ResponseEntity.ok()
                .header("Cache-Control", "public, max-age=300")
                .body(posts);
    }

    /**
     * Resolve domain from headers, preferring X-Blog-Domain over Host.
     */
    private String resolveDomain(String blogDomain, String host) {
        if (blogDomain != null && !blogDomain.isBlank()) {
            return blogDomain;
        }
        return host != null ? host : "localhost";
    }
}
