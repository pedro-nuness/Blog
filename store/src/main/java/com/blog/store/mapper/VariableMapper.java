package com.blog.store.mapper;

import com.blog.store.domain.entity.Variable;
import com.blog.store.dto.request.VariableRequest;
import com.blog.store.dto.response.VariableResponse;
import org.springframework.stereotype.Component;

@Component
public class VariableMapper {

    public Variable toEntity(VariableRequest request) {
        return Variable.builder()
                .key(request.getKey())
                .value(request.getValue())
                .scope(request.getScope())
                .description(request.getDescription())
                .build();
    }

    public VariableResponse toResponse(Variable variable) {
        return VariableResponse.builder()
                .id(variable.getId())
                .key(variable.getKey())
                .value(variable.getValue())
                .scope(variable.getScope())
                .blogId(variable.getBlog() != null ? variable.getBlog().getId() : null)
                .blogSlug(variable.getBlog() != null ? variable.getBlog().getSlug() : null)
                .description(variable.getDescription())
                .isSystem(variable.getIsSystem())
                .createdAt(variable.getCreatedAt())
                .updatedAt(variable.getUpdatedAt())
                .build();
    }
}
