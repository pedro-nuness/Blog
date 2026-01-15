package com.blog.store.mapper;

import com.blog.store.domain.entity.Category;
import com.blog.store.dto.request.CreateCategoryRequest;
import com.blog.store.dto.response.CategoryResponse;
import org.springframework.stereotype.Component;

@Component
public class CategoryMapper {

    public Category toEntity(CreateCategoryRequest request) {
        return Category.builder()
                .name(request.getName())
                .slug(request.getSlug())
                .description(request.getDescription())
                .icon(request.getIcon())
                .color(request.getColor())
                .displayOrder(request.getDisplayOrder() != null ? request.getDisplayOrder() : 0)
                .active(request.getActive() == null || request.getActive())
                .featured(request.getFeatured() != null && request.getFeatured())
                .forPosts(request.getForPosts() != null ? request.getForPosts() : true)
                .forProducts(request.getForProducts() != null ? request.getForProducts() : false)
                .build();
    }

    public CategoryResponse toResponse(Category category) {
        return CategoryResponse.builder()
                .id(category.getId())
                .name(category.getName())
                .slug(category.getSlug())
                .description(category.getDescription())
                .icon(category.getIcon())
                .color(category.getColor())
                .imageId(category.getImage() != null ? category.getImage().getFileId().toString() : null)
                .imageUrl(category.getImage() != null ? "/api/v1/files/" + category.getImage().getFileId() + "/download" : null)
                .displayOrder(category.getDisplayOrder())
                .active(category.getActive())
                .featured(category.getFeatured())
                .forPosts(category.getForPosts())
                .forProducts(category.getForProducts())
                .postCount((long) category.getPosts().size())
                .createdAt(category.getCreatedAt())
                .updatedAt(category.getUpdatedAt())
                .build();
    }

    public CategoryResponse toResponseWithPostCount(Category category, long postCount) {
        return CategoryResponse.builder()
                .id(category.getId())
                .name(category.getName())
                .slug(category.getSlug())
                .description(category.getDescription())
                .icon(category.getIcon())
                .color(category.getColor())
                .imageId(category.getImage() != null ? category.getImage().getFileId().toString() : null)
                .imageUrl(category.getImage() != null ? "/api/v1/files/" + category.getImage().getFileId() + "/download" : null)
                .displayOrder(category.getDisplayOrder())
                .active(category.getActive())
                .featured(category.getFeatured())
                .forPosts(category.getForPosts())
                .forProducts(category.getForProducts())
                .postCount(postCount)
                .createdAt(category.getCreatedAt())
                .updatedAt(category.getUpdatedAt())
                .build();
    }
}
