package com.blog.store.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateStoreRequest(
    @NotBlank(message = "Slug é obrigatório")
    @Size(max = 100, message = "Slug deve ter no máximo 100 caracteres")
    String slug,

    @NotBlank(message = "Nome é obrigatório")
    @Size(max = 255, message = "Nome deve ter no máximo 255 caracteres")
    String name,

    @Size(max = 2000, message = "URL do logo deve ter no máximo 2000 caracteres")
    String logoUrl,

    @Size(max = 2000, message = "URL base deve ter no máximo 2000 caracteres")
    String baseUrl,

    @Size(max = 20, message = "Cor deve ter no máximo 20 caracteres")
    String color,

    Boolean active,

    Integer displayOrder
) {}
