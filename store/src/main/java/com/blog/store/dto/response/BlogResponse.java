package com.blog.store.dto.response;

import com.blog.store.domain.enums.BlogStatus;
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
public class BlogResponse {

    private UUID id;
    private String slug;
    private String name;
    private String baseUrl;
    private Map<String, Object> themeConfig;
    private BlogStatus status;
    private Instant createdAt;
    private Instant updatedAt;
}
