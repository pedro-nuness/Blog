package com.blog.store.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.UUID;

public record CreateProductLinkRequest(
    @NotNull(message = "ID da loja é obrigatório")
    UUID storeId,

    @NotBlank(message = "URL de afiliado é obrigatória")
    @Size(max = 2000, message = "URL de afiliado deve ter no máximo 2000 caracteres")
    String affiliateUrl,

    BigDecimal price,

    BigDecimal originalPrice,

    @Size(max = 10, message = "Moeda deve ter no máximo 10 caracteres")
    String currency,

    Boolean active,

    Boolean isBestPrice
) {}
