package com.blog.store.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CategoryResponse {

    private UUID id;
    private String name;
    private String slug;
    private String description;
    private String icon;
    private String color;
    private String imageId;
    private String imageUrl;
    private Integer displayOrder;
    private Boolean active;
    private Boolean featured;
    private Boolean forPosts;
    private Boolean forProducts;
    private Long postCount;
    private Instant createdAt;
    private Instant updatedAt;
}
