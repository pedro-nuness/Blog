package com.blog.store.mapper;

import com.blog.store.domain.entity.Blog;
import com.blog.store.dto.request.CreateBlogRequest;
import com.blog.store.dto.response.BlogConfigResponse;
import com.blog.store.dto.response.BlogResponse;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class BlogMapper {

    public Blog toEntity(CreateBlogRequest request) {
        return Blog.builder()
                .slug(request.getSlug())
                .name(request.getName())
                .baseUrl(request.getBaseUrl())
                .build();
    }

    public BlogResponse toResponse(Blog blog) {
        return BlogResponse.builder()
                .id(blog.getId())
                .slug(blog.getSlug())
                .name(blog.getName())
                .baseUrl(blog.getBaseUrl())
                .themeConfig(blog.getThemeConfig())
                .status(blog.getStatus())
                .createdAt(blog.getCreatedAt())
                .updatedAt(blog.getUpdatedAt())
                .build();
    }

    public BlogConfigResponse toConfigResponse(Blog blog, Map<String, String> mergedVariables) {
        return BlogConfigResponse.builder()
                .blogSlug(blog.getSlug())
                .blogName(blog.getName())
                .baseUrl(blog.getBaseUrl())
                .variables(mergedVariables)
                .themeConfig(blog.getThemeConfig())
                .build();
    }
}
