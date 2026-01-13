package com.blog.store.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalyticsEventRequest {

    @NotBlank(message = "Blog slug is required")
    private String blogSlug;

    private String postSlug;

    @NotBlank(message = "Event type is required")
    private String eventType;

    private String referrer;

    private Map<String, String> utmParams;

    @Min(0)
    private Integer timeOnPage;

    @Min(0)
    @Max(100)
    private Integer scrollPercentage;
}
