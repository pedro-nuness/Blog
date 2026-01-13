package com.blog.store.dto.request;

import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateProductRequest {

    @Size(max = 255, message = "Product name must be at most 255 characters")
    private String name;

    @Size(max = 1000, message = "Description must be at most 1000 characters")
    private String description;

    @Size(max = 2000, message = "Image URL must be at most 2000 characters")
    private String imageUrl;

    private UUID imageId;

    @Size(max = 100, message = "Brand must be at most 100 characters")
    private String brand;

    @Size(max = 50, message = "Category must be at most 50 characters")
    private String category;

    private Double rating;

    private Integer reviewCount;

    private Map<String, Object> attributes;

    private Boolean active;
}
