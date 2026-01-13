package com.blog.store.dto.request;

import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.UUID;

public record UpdateProductLinkRequest(
    UUID storeId,

    @Size(max = 2000, message = "URL de afiliado deve ter no máximo 2000 caracteres")
    String affiliateUrl,

    BigDecimal price,

    BigDecimal originalPrice,

    @Size(max = 10, message = "Moeda deve ter no máximo 10 caracteres")
    String currency,

    Boolean active,

    Boolean isBestPrice
) {}
