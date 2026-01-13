package com.blog.store.dto.response;

import com.blog.store.domain.enums.UserRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {

    private UUID id;
    private String email;
    private String fullName;
    private UserRole role;
    private Boolean active;
    private Set<String> assignedBlogSlugs;
    private Instant createdAt;
    private Instant updatedAt;
}
