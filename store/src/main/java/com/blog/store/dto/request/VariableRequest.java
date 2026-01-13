package com.blog.store.dto.request;

import com.blog.store.domain.enums.VariableScope;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VariableRequest {

    @NotBlank(message = "Key is required")
    @Size(min = 1, max = 100, message = "Key must be between 1 and 100 characters")
    private String key;

    @NotBlank(message = "Value is required")
    private String value;

    @NotNull(message = "Scope is required")
    private VariableScope scope;

    private UUID blogId;

    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;
}
