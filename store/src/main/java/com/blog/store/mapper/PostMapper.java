package com.blog.store.mapper;

import com.blog.store.domain.entity.Category;
import com.blog.store.domain.entity.Post;
import com.blog.store.dto.request.CreatePostRequest;
import com.blog.store.dto.response.PostResponse;
import com.blog.store.dto.response.PostSummaryResponse;
import org.springframework.stereotype.Component;

import java.util.stream.Collectors;

@Component
public class PostMapper {

    public Post toEntity(CreatePostRequest request) {
        return Post.builder()
                .title(request.getTitle())
                .slug(request.getSlug())
                .content(request.getContent())
                .excerpt(request.getExcerpt())
                .publishedAt(request.getPublishedAt())
                .seoMetadata(request.getSeoMetadata() != null ? request.getSeoMetadata() : new java.util.HashMap<>())
                .build();
    }

    public PostResponse toResponse(Post post) {
        return PostResponse.builder()
                .id(post.getId())
                .blogSlug(post.getBlog() != null ? post.getBlog().getSlug() : null)
                .title(post.getTitle())
                .slug(post.getSlug())
                .content(post.getContent())
                .excerpt(post.getExcerpt())
                .status(post.getStatus())
                .publishedAt(post.getPublishedAt())
                .seoMetadata(post.getSeoMetadata())
                .authorName(post.getAuthor() != null ? post.getAuthor().getFullName() : null)
                .featuredImageId(post.getFeaturedImage() != null ? post.getFeaturedImage().getFileId() : null)
                .viewCount(post.getViewCount())
                .categories(post.getCategories() != null ? 
                    post.getCategories().stream()
                        .map(cat -> PostResponse.CategorySummary.builder()
                            .id(cat.getId().toString())
                            .name(cat.getName())
                            .slug(cat.getSlug())
                            .build())
                        .collect(Collectors.toList()) 
                    : null)
                .createdAt(post.getCreatedAt())
                .updatedAt(post.getUpdatedAt())
                .build();
    }

    public PostSummaryResponse toSummaryResponse(Post post) {
        return PostSummaryResponse.builder()
                .id(post.getId())
                .title(post.getTitle())
                .slug(post.getSlug())
                .excerpt(post.getExcerpt())
                .publishedAt(post.getPublishedAt())
                .featuredImageId(post.getFeaturedImage() != null ? post.getFeaturedImage().getFileId() : null)
                .authorName(post.getAuthor() != null ? post.getAuthor().getFullName() : null)
                .categories(post.getCategories() != null ? 
                    post.getCategories().stream()
                        .map(Category::getName)
                        .collect(Collectors.toList()) 
                    : null)
                .featured(post.getFeatured())
                .seoMetadata(post.getSeoMetadata())
                .build();
    }
}
