package com.blog.store.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Summarized post response for list endpoints (without full content).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PostSummaryResponse {

    private UUID id;
    private String title;
    private String slug;
    private String excerpt;
    private Instant publishedAt;
    private UUID featuredImageId;
    private String authorName;
    private List<String> categories;
    private Boolean featured;
    private Map<String, Object> seoMetadata;
}
