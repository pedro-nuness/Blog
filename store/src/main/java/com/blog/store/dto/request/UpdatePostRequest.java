package com.blog.store.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdatePostRequest {

    @Size(min = 3, max = 500, message = "Title must be between 3 and 500 characters")
    private String title;

    @Size(min = 3, max = 255, message = "Slug must be between 3 and 255 characters")
    @Pattern(regexp = "^[a-z0-9-]+$", message = "Slug must contain only lowercase letters, numbers and hyphens")
    private String slug;

    private String content;

    @Size(max = 1000, message = "Excerpt must not exceed 1000 characters")
    private String excerpt;

    private String status;

    private Instant publishedAt;

    private Map<String, Object> seoMetadata;

    private UUID featuredImageId;

    private Boolean removeFeaturedImage;

    private List<UUID> categoryIds;
}
