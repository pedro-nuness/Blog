package com.blog.store.dto.request;

import jakarta.validation.constraints.NotBlank;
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
public class CreateCategoryRequest {

    @NotBlank(message = "Nome é obrigatório")
    @Size(min = 2, max = 100, message = "Nome deve ter entre 2 e 100 caracteres")
    private String name;

    @Size(max = 100, message = "Slug deve ter no máximo 100 caracteres")
    private String slug;

    @Size(max = 500, message = "Descrição deve ter no máximo 500 caracteres")
    private String description;

    @Size(max = 50, message = "Ícone deve ter no máximo 50 caracteres")
    private String icon;

    @Size(max = 7, message = "Cor deve ter no máximo 7 caracteres")
    private String color;

    private UUID imageId;

    private Integer displayOrder;

    private Boolean active;

    private Boolean featured;

    @Builder.Default
    private Boolean forPosts = true;

    @Builder.Default
    private Boolean forProducts = false;
}
