package com.blog.store.controller.pub;

import com.blog.store.dto.response.PostProductResponse;
import com.blog.store.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/public/v1/blogs/{blogSlug}")
@RequiredArgsConstructor
@Tag(name = "Public Products", description = "Public product endpoints")
public class PublicProductController {

    private final ProductService productService;

    @GetMapping("/posts/{postSlug}/products")
    @Operation(summary = "Get all products for a published post")
    public ResponseEntity<List<PostProductResponse>> getPostProducts(
            @PathVariable String blogSlug,
            @PathVariable String postSlug) {
        return ResponseEntity.ok(productService.getPublishedPostProducts(blogSlug, postSlug));
    }

    @PostMapping("/links/{linkId}/click")
    @Operation(summary = "Track product link click")
    public ResponseEntity<Void> trackLinkClick(@PathVariable String blogSlug, @PathVariable UUID linkId) {
        productService.incrementLinkClickCount(linkId);
        return ResponseEntity.ok().build();
    }
}
