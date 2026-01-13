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
     * Collects an analytics event and buffers it in Redis.
     */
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

        // Push to Redis buffer
        redisTemplate.opsForList().rightPush(ANALYTICS_BUFFER_KEY, event);
        log.debug("Buffered analytics event for blog: {}", request.getBlogSlug());
    }

    /**
     * Scheduled worker that flushes buffered analytics events to the database.
     * Runs every 10 seconds or when buffer reaches BATCH_SIZE.
     */
    @Scheduled(fixedRate = 10000)
    @Transactional
    public void flushAnalyticsBuffer() {
        Long bufferSize = redisTemplate.opsForList().size(ANALYTICS_BUFFER_KEY);
        if (bufferSize == null || bufferSize == 0) {
            return;
        }

        int batchCount = Math.min(bufferSize.intValue(), BATCH_SIZE);
        List<AnalyticsEvent> events = new ArrayList<>();

        for (int i = 0; i < batchCount; i++) {
            Object eventObj = redisTemplate.opsForList().leftPop(ANALYTICS_BUFFER_KEY);
            if (eventObj instanceof AnalyticsEvent event) {
                events.add(event);
            }
        }

        if (!events.isEmpty()) {
            analyticsEventRepository.saveAll(events);
            log.info("Flushed {} analytics events to database", events.size());

            // Update post metrics
            updatePostMetrics(events);
        }
    }

    /**
     * Updates aggregated post metrics based on new events.
     */
    @Transactional
    protected void updatePostMetrics(List<AnalyticsEvent> events) {
        Map<UUID, List<AnalyticsEvent>> eventsByPost = new HashMap<>();

        for (AnalyticsEvent event : events) {
            if (event.getPostId() != null && "pageview".equals(event.getEventType())) {
                eventsByPost.computeIfAbsent(event.getPostId(), k -> new ArrayList<>()).add(event);
            }
        }

        LocalDate today = LocalDate.now(ZoneOffset.UTC);

        for (Map.Entry<UUID, List<AnalyticsEvent>> entry : eventsByPost.entrySet()) {
            UUID postId = entry.getKey();
            List<AnalyticsEvent> postEvents = entry.getValue();

            if (postEvents.isEmpty()) continue;

            UUID blogId = postEvents.get(0).getBlogId();
            
            PostMetrics metrics = postMetricsRepository.findByPostIdAndMetricDate(postId, today)
                    .orElse(PostMetrics.builder()
                            .blogId(blogId)
                            .postId(postId)
                            .metricDate(today)
                            .build());

            metrics.setPageViews(metrics.getPageViews() + postEvents.size());

            // Calculate unique visitors (by IP hash)
            Set<String> uniqueIps = new HashSet<>();
            for (AnalyticsEvent event : postEvents) {
                if (event.getIpHash() != null) {
                    uniqueIps.add(event.getIpHash());
                }
            }
            metrics.setUniqueVisitors(metrics.getUniqueVisitors() + uniqueIps.size());

            // Calculate average time on page
            double avgTime = postEvents.stream()
                    .filter(e -> e.getTimeOnPage() != null)
                    .mapToInt(AnalyticsEvent::getTimeOnPage)
                    .average()
                    .orElse(0.0);
            metrics.setAvgTimeOnPage(avgTime);

            // Calculate average scroll percentage
            double avgScroll = postEvents.stream()
                    .filter(e -> e.getScrollPercentage() != null)
                    .mapToInt(AnalyticsEvent::getScrollPercentage)
                    .average()
                    .orElse(0.0);
            metrics.setAvgScrollPercentage(avgScroll);

            postMetricsRepository.save(metrics);
        }
    }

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
