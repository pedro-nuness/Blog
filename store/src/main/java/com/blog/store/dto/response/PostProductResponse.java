package com.blog.store.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PostProductResponse {

    private UUID id;
    private UUID productId;
    private String name;
    private String description;
    private String imageUrl;
    private UUID imageId;
    private String brand;
    private String category;
    private Double rating;
    private Integer reviewCount;
    private Integer position;
    private Boolean featured;
    private String customTitle;
    private String customDescription;
    private List<ProductLinkResponse> links;
    private Instant createdAt;

    // Computed fields
    public String getDisplayName() {
        return customTitle != null ? customTitle : name;
    }

    public String getDisplayDescription() {
        return customDescription != null ? customDescription : description;
    }
}
