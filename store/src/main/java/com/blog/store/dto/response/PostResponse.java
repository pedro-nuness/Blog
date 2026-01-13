package com.blog.store.dto.response;

import com.blog.store.domain.enums.PostStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PostResponse {

    private UUID id;
    private String blogSlug;
    private String title;
    private String slug;
    private String content;
    private String excerpt;
    private PostStatus status;
    private Instant publishedAt;
    private Map<String, Object> seoMetadata;
    private String authorName;
    private UUID featuredImageId;
    private Long viewCount;
    private Instant createdAt;
    private Instant updatedAt;
}
