package com.blog.store.service;

import com.blog.store.domain.entity.AnalyticsEvent;
import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.entity.Post;
import com.blog.store.domain.entity.PostMetrics;
import com.blog.store.dto.request.AnalyticsEventRequest;
import com.blog.store.repository.AnalyticsEventRepository;
import com.blog.store.repository.BlogRepository;
import com.blog.store.repository.PostMetricsRepository;
import com.blog.store.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AnalyticsService {

    private final RedisTemplate<String, Object> redisTemplate;
    private final AnalyticsEventRepository analyticsEventRepository;
    private final PostMetricsRepository postMetricsRepository;
    private final BlogRepository blogRepository;
    private final PostRepository postRepository;

    private static final String ANALYTICS_BUFFER_KEY = "analytics:buffer";
    private static final int BATCH_SIZE = 100;

    /**
     * Collects an analytics event and saves it directly to the database.
     */
    @Transactional
    public void collectEvent(AnalyticsEventRequest request, String userAgent, String clientIp) {
        Blog blog = blogRepository.findBySlug(request.getBlogSlug()).orElse(null);
        if (blog == null) {
            log.warn("Analytics event for unknown blog: {}", request.getBlogSlug());
            return;
        }

        UUID postId = null;
        if (request.getPostSlug() != null) {
            Post post = postRepository.findByBlogSlugAndSlug(request.getBlogSlug(), request.getPostSlug())
                    .orElse(null);
            if (post != null) {
                postId = post.getId();
            }
        }

        AnalyticsEvent event = AnalyticsEvent.builder()
                .blogId(blog.getId())
                .postId(postId)
                .eventType(request.getEventType())
                .userAgent(userAgent)
                .referrer(request.getReferrer())
                .ipHash(hashIp(clientIp))
                .utmParams(request.getUtmParams() != null ? request.getUtmParams() : new HashMap<>())
                .timeOnPage(request.getTimeOnPage())
                .scrollPercentage(request.getScrollPercentage())
                .build();

        // Save directly to database
        analyticsEventRepository.save(event);
        
        // Update metrics if it's a pageview
        if ("pageview".equals(event.getEventType())) {
            updatePostMetricsForEvent(event);
        }
        
        log.debug("Saved analytics event for blog: {}", request.getBlogSlug());
    }

    /**
     * Updates post metrics for a single event (real-time update)
     */
    @Transactional
    protected void updatePostMetricsForEvent(AnalyticsEvent event) {
        if (event.getPostId() == null) return;

        // Check if this IP was already counted today BEFORE the current event was saved
        boolean isNewUniqueVisitor = false;
        if (event.getIpHash() != null) {
            LocalDate today = LocalDate.now(ZoneOffset.UTC);
            Instant startOfDay = today.atStartOfDay(ZoneOffset.UTC).toInstant();
            Instant endOfDay = today.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();
            
            long eventsFromThisIpToday = analyticsEventRepository.countByPostIdAndIpHashAndDateRange(
                event.getPostId(),
                event.getIpHash(),
                startOfDay,
                endOfDay
            );
            
            // If count is 1, this is the first event from this IP today (the one we just saved)
            isNewUniqueVisitor = (eventsFromThisIpToday == 1);
        }

        // Update Post.viewCount
        Post post = postRepository.findById(event.getPostId()).orElse(null);
        if (post != null) {
            post.setViewCount(post.getViewCount() + 1);
            postRepository.save(post);
        }

        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        
        PostMetrics metrics = postMetricsRepository.findByPostIdAndMetricDate(event.getPostId(), today)
                .orElse(PostMetrics.builder()
                        .blogId(event.getBlogId())
                        .postId(event.getPostId())
                        .metricDate(today)
                        .pageViews(0L)
                        .uniqueVisitors(0L)
                        .avgTimeOnPage(0.0)
                        .avgScrollPercentage(0.0)
                        .build());

        metrics.setPageViews(metrics.getPageViews() + 1);

        // Update unique visitors count - only if this is the first visit from this IP today
        if (isNewUniqueVisitor) {
            metrics.setUniqueVisitors(metrics.getUniqueVisitors() + 1);
        }

        // Update time on page if available
        if (event.getTimeOnPage() != null && event.getTimeOnPage() > 0) {
            long currentViews = metrics.getPageViews();
            double currentAvg = metrics.getAvgTimeOnPage();
            double newAvg = ((currentAvg * (currentViews - 1)) + event.getTimeOnPage()) / currentViews;
            metrics.setAvgTimeOnPage(newAvg);
        }

        // Update scroll percentage if available
        if (event.getScrollPercentage() != null && event.getScrollPercentage() > 0) {
            long currentViews = metrics.getPageViews();
            double currentAvg = metrics.getAvgScrollPercentage();
            double newAvg = ((currentAvg * (currentViews - 1)) + event.getScrollPercentage()) / currentViews;
            metrics.setAvgScrollPercentage(newAvg);
        }

        postMetricsRepository.save(metrics);
    }

    /**
     * Scheduled worker removed - metrics are now updated in real-time
     */

    /**
     * Get metrics for a specific post within a date range.
     */
    @Transactional(readOnly = true)
    public List<PostMetrics> getPostMetrics(UUID postId, LocalDate startDate, LocalDate endDate) {
        return postMetricsRepository.findByPostIdAndDateRange(postId, startDate, endDate);
    }

    /**
     * Get aggregated metrics for a blog within a date range.
     */
    @Transactional(readOnly = true)
    public Long getBlogPageViews(UUID blogId, LocalDate startDate, LocalDate endDate) {
        Long views = postMetricsRepository.sumPageViewsByBlogIdAndDateRange(blogId, startDate, endDate);
        return views != null ? views : 0L;
    }

    private String hashIp(String ip) {
        if (ip == null) return null;
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(ip.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            return null;
        }
    }
}
