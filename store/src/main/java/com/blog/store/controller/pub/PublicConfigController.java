package com.blog.store.controller.pub;

import com.blog.store.dto.response.BlogConfigResponse;
import com.blog.store.service.BlogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/public/v1/config")
@RequiredArgsConstructor
@Tag(name = "Public - Configuration", description = "Public endpoints for blog configuration")
public class PublicConfigController {

    private final BlogService blogService;

    @GetMapping("/{blogSlug}")
    @Operation(summary = "Get blog configuration", 
               description = "Returns merged theme variables (Global + Blog-specific) for a blog")
    public ResponseEntity<BlogConfigResponse> getBlogConfig(
            @Parameter(description = "Blog slug identifier") @PathVariable String blogSlug) {
        BlogConfigResponse config = blogService.getBlogConfig(blogSlug);
        return ResponseEntity.ok()
                .header("Cache-Control", "public, max-age=86400")
                .body(config);
    }
}
