package com.blog.store.dto.response;

import com.blog.store.domain.enums.VariableScope;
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
public class VariableResponse {

    private UUID id;
    private String key;
    private String value;
    private VariableScope scope;
    private UUID blogId;
    private String blogSlug;
    private String description;
    private Boolean isSystem;
    private Instant createdAt;
    private Instant updatedAt;
}
