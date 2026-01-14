package com.blog.store.dto.response;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class BlogStatsResponse {
    private long totalPosts;
    private long publishedPosts;
    private long draftPosts;
    private long totalProducts;
    private long activeProducts;
    private long totalPageViews;
    private long totalUniqueVisitors;
    private long totalLinkClicks;
    private double avgTimeOnPage;
    private List<TopPostResponse> topPosts;
    private List<TopProductResponse> topProducts;
    private List<DailyStatsResponse> dailyStats;

    @Data
    @Builder
    public static class TopPostResponse {
        private String slug;
        private String title;
        private long views;
        private long uniqueVisitors;
    }

    @Data
    @Builder
    public static class TopProductResponse {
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
