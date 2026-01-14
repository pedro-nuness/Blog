package com.blog.store.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class DashboardStatsResponse {
    private long totalBlogs;
    private long totalPosts;
    private long publishedPosts;
    private long totalProducts;
    private long activeProducts;
    private long totalPageViews;
    private long totalUniqueVisitors;
    private long totalLinkClicks;
    private double avgTimeOnPage;
    private List<BlogSummaryStats> blogStats;
    private List<TopPostResponse> topPosts;
    private List<TopProductResponse> topProducts;
    private List<DailyStatsResponse> dailyStats;

    @Data
    @Builder
    public static class BlogSummaryStats {
        private String slug;
        private String name;
        private long posts;
        private long products;
        private long pageViews;
        private long linkClicks;
    }

    @Data
    @Builder
    public static class TopPostResponse {
        private String blogSlug;
        private String postSlug;
        private String title;
        private long views;
        private long uniqueVisitors;
    }

    @Data
    @Builder
    public static class TopProductResponse {
        private String blogSlug;
        private String productId;
        private String name;
        private long clicks;
    }

    @Data
    @Builder
    public static class DailyStatsResponse {
        private String date;
        private long pageViews;
        private long uniqueVisitors;
        private long linkClicks;
    }
}
