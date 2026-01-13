package com.blog.store.controller.pub;

import com.blog.store.dto.request.AnalyticsEventRequest;
import com.blog.store.service.AnalyticsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/public/v1/analytics")
@RequiredArgsConstructor
@Tag(name = "Public - Analytics", description = "Public endpoints for analytics collection")
public class PublicAnalyticsController {

    private final AnalyticsService analyticsService;

    @PostMapping("/event")
    @Operation(summary = "Collect analytics event", 
               description = "Collects pageview, click, or other analytics events")
    public ResponseEntity<Void> collectEvent(
            @Valid @RequestBody AnalyticsEventRequest request,
            HttpServletRequest httpRequest) {
        
        String userAgent = httpRequest.getHeader("User-Agent");
        String clientIp = getClientIp(httpRequest);
        
        analyticsService.collectEvent(request, userAgent, clientIp);
        
        return ResponseEntity.noContent()
                .header("Cache-Control", "no-store")
                .build();
    }

    private String getClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0].trim();
        }
        String xRealIp = request.getHeader("X-Real-IP");
        if (xRealIp != null && !xRealIp.isEmpty()) {
            return xRealIp;
        }
        return request.getRemoteAddr();
    }
}
