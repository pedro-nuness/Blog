package com.blog.store.mapper;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.entity.User;
import com.blog.store.dto.request.CreateUserRequest;
import com.blog.store.dto.response.UserResponse;
import org.springframework.stereotype.Component;

import java.util.stream.Collectors;

@Component
public class UserMapper {

    public User toEntity(CreateUserRequest request) {
        return User.builder()
                .email(request.getEmail())
                .fullName(request.getFullName())
                .role(request.getRole())
                .build();
    }

    public UserResponse toResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .active(user.getActive())
                .assignedBlogSlugs(
                    user.getAssignedBlogs().stream()
                        .map(Blog::getSlug)
                        .collect(Collectors.toSet())
                )
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}
