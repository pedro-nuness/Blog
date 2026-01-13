package com.blog.store.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record ProductLinkResponse(
    UUID id,
    UUID productId,
    StoreResponse store,
    String affiliateUrl,
    BigDecimal price,
    BigDecimal originalPrice,
    String currency,
    Boolean active,
    Boolean isBestPrice,
    Long clickCount,
    Instant createdAt,
    Instant updatedAt
) {}
