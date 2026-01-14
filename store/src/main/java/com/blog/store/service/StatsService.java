package com.blog.store.service;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.entity.Post;
import com.blog.store.domain.entity.Product;
import com.blog.store.domain.enums.PostStatus;
import com.blog.store.dto.response.BlogStatsResponse;
import com.blog.store.dto.response.DashboardStatsResponse;
import com.blog.store.exception.ResourceNotFoundException;
import com.blog.store.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StatsService {

    private final BlogRepository blogRepository;
    private final PostRepository postRepository;
    private final ProductRepository productRepository;
    private final ProductLinkRepository productLinkRepository;
    private final PostMetricsRepository postMetricsRepository;
    private final AnalyticsEventRepository analyticsEventRepository;

    public BlogStatsResponse getBlogStats(String blogSlug, int days) {
        Blog blog = blogRepository.findBySlug(blogSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Blog", "slug", blogSlug));

        UUID blogId = blog.getId();
        LocalDate startDate = LocalDate.now().minusDays(days);

        // Post counts
        long totalPosts = postRepository.countByBlogId(blogId);
        long publishedPosts = postRepository.countByBlogIdAndStatus(blogId, PostStatus.PUBLISHED);
        long draftPosts = postRepository.countByBlogIdAndStatus(blogId, PostStatus.DRAFT);

        // Product counts
        long totalProducts = productRepository.countByBlogId(blogId);
        long activeProducts = productRepository.countByBlogIdAndActiveTrue(blogId);

        // Metrics
        long totalPageViews = postRepository.sumViewCountByBlogId(blogId);
        long totalUniqueVisitors = postMetricsRepository.sumUniqueVisitorsByBlogId(blogId);
        long totalLinkClicks = productLinkRepository.sumClickCountByBlogId(blogId);
        double avgTimeOnPage = postMetricsRepository.avgTimeOnPageByBlogId(blogId);

        // Top posts
        List<Post> topPostsList = postRepository.findTopPostsByBlogId(blogId, PageRequest.of(0, 5));
        List<BlogStatsResponse.TopPostResponse> topPosts = topPostsList.stream()
                .map(post -> BlogStatsResponse.TopPostResponse.builder()
                        .slug(post.getSlug())
                        .title(post.getTitle())
                        .views(post.getViewCount())
                        .uniqueVisitors(0L) // Would need additional query
                        .build())
                .collect(Collectors.toList());

        // Top products
        List<Object[]> topProductsList = productLinkRepository.findTopProductsByBlogId(blogId, PageRequest.of(0, 5));
        List<BlogStatsResponse.TopProductResponse> topProducts = topProductsList.stream()
                .map(row -> {
                    Product product = (Product) row[0];
                    Long clicks = (Long) row[1];
                    return BlogStatsResponse.TopProductResponse.builder()
                            .productId(product.getId().toString())
                            .name(product.getName())
                            .clicks(clicks != null ? clicks : 0L)
                            .build();
                })
                .collect(Collectors.toList());

        // Daily stats
        List<Object[]> dailyStatsList = postMetricsRepository.getDailyStatsByBlogId(blogId, startDate);
        List<BlogStatsResponse.DailyStatsResponse> dailyStats = dailyStatsList.stream()
                .map(row -> BlogStatsResponse.DailyStatsResponse.builder()
                        .date(row[0].toString())
                        .pageViews(row[1] != null ? ((Number) row[1]).longValue() : 0L)
                        .uniqueVisitors(row[2] != null ? ((Number) row[2]).longValue() : 0L)
                        .linkClicks(0L) // Would need additional query per day
                        .build())
                .collect(Collectors.toList());

        return BlogStatsResponse.builder()
                .totalPosts(totalPosts)
                .publishedPosts(publishedPosts)
                .draftPosts(draftPosts)
                .totalProducts(totalProducts)
                .activeProducts(activeProducts)
                .totalPageViews(totalPageViews)
                .totalUniqueVisitors(totalUniqueVisitors)
                .totalLinkClicks(totalLinkClicks)
                .avgTimeOnPage(avgTimeOnPage)
                .topPosts(topPosts)
                .topProducts(topProducts)
                .dailyStats(dailyStats)
                .build();
    }

    public DashboardStatsResponse getDashboardStats(int days) {
        LocalDate startDate = LocalDate.now().minusDays(days);

        // Blog count
        long totalBlogs = blogRepository.count();

        // Post counts
        long totalPosts = postRepository.count();
        long publishedPosts = postRepository.countByStatus(PostStatus.PUBLISHED);

        // Product counts
        long totalProducts = productRepository.count();
        long activeProducts = productRepository.countByActiveTrue();

        // Metrics
        long totalPageViews = postRepository.sumTotalViewCount();
        long totalUniqueVisitors = postMetricsRepository.sumTotalUniqueVisitors();
        long totalLinkClicks = productLinkRepository.sumTotalClickCount();
        double avgTimeOnPage = postMetricsRepository.avgTotalTimeOnPage();

        // Blog summary stats
        List<Blog> blogs = blogRepository.findAll();
        List<DashboardStatsResponse.BlogSummaryStats> blogStats = blogs.stream()
                .map(blog -> DashboardStatsResponse.BlogSummaryStats.builder()
                        .slug(blog.getSlug())
                        .name(blog.getName())
                        .posts(postRepository.countByBlogId(blog.getId()))
                        .products(productRepository.countByBlogId(blog.getId()))
                        .pageViews(postRepository.sumViewCountByBlogId(blog.getId()))
                        .linkClicks(productLinkRepository.sumClickCountByBlogId(blog.getId()))
                        .build())
                .collect(Collectors.toList());

        // Top posts
        List<Post> topPostsList = postRepository.findTopPosts(PageRequest.of(0, 10));
        List<DashboardStatsResponse.TopPostResponse> topPosts = topPostsList.stream()
                .map(post -> DashboardStatsResponse.TopPostResponse.builder()
                        .blogSlug(post.getBlog().getSlug())
                        .postSlug(post.getSlug())
                        .title(post.getTitle())
                        .views(post.getViewCount())
                        .uniqueVisitors(0L)
                        .build())
                .collect(Collectors.toList());

        // Top products
        List<Object[]> topProductsList = productLinkRepository.findTopProducts(PageRequest.of(0, 10));
        List<DashboardStatsResponse.TopProductResponse> topProducts = topProductsList.stream()
                .map(row -> {
                    Product product = (Product) row[0];
                    Long clicks = (Long) row[1];
                    return DashboardStatsResponse.TopProductResponse.builder()
                            .blogSlug(product.getBlog().getSlug())
                            .productId(product.getId().toString())
                            .name(product.getName())
                            .clicks(clicks != null ? clicks : 0L)
                            .build();
                })
                .collect(Collectors.toList());

        // Daily stats
        List<Object[]> dailyStatsList = postMetricsRepository.getDailyStatsGlobal(startDate);
        List<DashboardStatsResponse.DailyStatsResponse> dailyStats = dailyStatsList.stream()
                .map(row -> DashboardStatsResponse.DailyStatsResponse.builder()
                        .date(row[0].toString())
                        .pageViews(row[1] != null ? ((Number) row[1]).longValue() : 0L)
                        .uniqueVisitors(row[2] != null ? ((Number) row[2]).longValue() : 0L)
                        .linkClicks(0L)
                        .build())
                .collect(Collectors.toList());

        return DashboardStatsResponse.builder()
                .totalBlogs(totalBlogs)
                .totalPosts(totalPosts)
                .publishedPosts(publishedPosts)
                .totalProducts(totalProducts)
                .activeProducts(activeProducts)
                .totalPageViews(totalPageViews)
                .totalUniqueVisitors(totalUniqueVisitors)
                .totalLinkClicks(totalLinkClicks)
                .avgTimeOnPage(avgTimeOnPage)
                .blogStats(blogStats)
                .topPosts(topPosts)
                .topProducts(topProducts)
                .dailyStats(dailyStats)
                .build();
    }
}
