package com.blog.store.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

/**
 * Response DTO for public blog configuration endpoint.
 * Contains merged variables (Global + Blog-specific).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BlogConfigResponse {

    private String blogSlug;
    private String blogName;
    private String baseUrl;
    private Map<String, String> variables;
    private Map<String, Object> themeConfig;
}
