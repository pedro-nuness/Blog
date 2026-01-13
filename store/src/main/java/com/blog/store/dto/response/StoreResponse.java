package com.blog.store.dto.response;

import java.time.Instant;
import java.util.UUID;

public record StoreResponse(
    UUID id,
    String slug,
    String name,
    String logoUrl,
    String baseUrl,
    String color,
    Boolean active,
    Integer displayOrder,
    Instant createdAt,
    Instant updatedAt
) {}
