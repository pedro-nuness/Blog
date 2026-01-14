package com.blog.store.controller.admin;

import com.blog.store.dto.response.BlogStatsResponse;
import com.blog.store.dto.response.DashboardStatsResponse;
import com.blog.store.service.StatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/v1/stats")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Admin - Stats", description = "Analytics and statistics endpoints")
public class AdminStatsController {

    private final StatsService statsService;

    @GetMapping("/dashboard")
    @Operation(summary = "Get dashboard stats", description = "Get global statistics for the admin dashboard")
    public ResponseEntity<DashboardStatsResponse> getDashboardStats(
            @RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(statsService.getDashboardStats(days));
    }

    @GetMapping("/blogs/{slug}")
    @Operation(summary = "Get blog stats", description = "Get statistics for a specific blog")
    public ResponseEntity<BlogStatsResponse> getBlogStats(
            @PathVariable String slug,
            @RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(statsService.getBlogStats(slug, days));
    }
}
