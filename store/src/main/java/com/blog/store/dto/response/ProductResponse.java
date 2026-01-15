package com.blog.store.dto.response;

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
public class ProductResponse {

    private UUID id;
    private String blogSlug;
    private String name;
    private String description;
    private String imageUrl;
    private UUID imageId;
    private String brand;
    private Double rating;
    private Integer reviewCount;
    private Map<String, Object> attributes;
    private Boolean active;
    private List<ProductLinkResponse> links;
    private List<CategorySummary> categories;
    private Instant createdAt;
    private Instant updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategorySummary {
        private UUID id;
        private String name;
        private String slug;
    }
}
