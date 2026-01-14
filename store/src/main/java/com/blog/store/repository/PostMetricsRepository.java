package com.blog.store.repository;

import com.blog.store.domain.entity.PostMetrics;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PostMetricsRepository extends JpaRepository<PostMetrics, UUID> {

    Optional<PostMetrics> findByPostIdAndMetricDate(UUID postId, LocalDate metricDate);

    List<PostMetrics> findByPostIdOrderByMetricDateDesc(UUID postId);

    @Query("SELECT pm FROM PostMetrics pm WHERE pm.postId = :postId " +
           "AND pm.metricDate BETWEEN :startDate AND :endDate ORDER BY pm.metricDate")
    List<PostMetrics> findByPostIdAndDateRange(
        @Param("postId") UUID postId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );

    @Query("SELECT pm FROM PostMetrics pm WHERE pm.blogId = :blogId " +
           "AND pm.metricDate BETWEEN :startDate AND :endDate ORDER BY pm.metricDate")
    List<PostMetrics> findByBlogIdAndDateRange(
        @Param("blogId") UUID blogId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );

    @Query("SELECT SUM(pm.pageViews) FROM PostMetrics pm WHERE pm.blogId = :blogId " +
           "AND pm.metricDate BETWEEN :startDate AND :endDate")
    Long sumPageViewsByBlogIdAndDateRange(
        @Param("blogId") UUID blogId,
        @Param("startDate") LocalDate startDate,
        @Param("endDate") LocalDate endDate
    );

    // Stats for a specific blog
    @Query("SELECT COALESCE(SUM(pm.pageViews), 0) FROM PostMetrics pm WHERE pm.blogId = :blogId")
    long sumPageViewsByBlogId(@Param("blogId") UUID blogId);

    @Query("SELECT COALESCE(SUM(pm.uniqueVisitors), 0) FROM PostMetrics pm WHERE pm.blogId = :blogId")
    long sumUniqueVisitorsByBlogId(@Param("blogId") UUID blogId);

    @Query("SELECT COALESCE(AVG(pm.avgTimeOnPage), 0) FROM PostMetrics pm WHERE pm.blogId = :blogId")
    double avgTimeOnPageByBlogId(@Param("blogId") UUID blogId);

    // Stats for all blogs (global)
    @Query("SELECT COALESCE(SUM(pm.pageViews), 0) FROM PostMetrics pm")
    long sumTotalPageViews();

    @Query("SELECT COALESCE(SUM(pm.uniqueVisitors), 0) FROM PostMetrics pm")
    long sumTotalUniqueVisitors();

    @Query("SELECT COALESCE(AVG(pm.avgTimeOnPage), 0) FROM PostMetrics pm")
    double avgTotalTimeOnPage();

    // Daily stats for blog
    @Query("SELECT pm.metricDate as date, SUM(pm.pageViews) as views, SUM(pm.uniqueVisitors) as visitors " +
           "FROM PostMetrics pm WHERE pm.blogId = :blogId " +
           "AND pm.metricDate >= :startDate " +
           "GROUP BY pm.metricDate ORDER BY pm.metricDate DESC")
    List<Object[]> getDailyStatsByBlogId(@Param("blogId") UUID blogId, @Param("startDate") LocalDate startDate);

    // Daily stats global
    @Query("SELECT pm.metricDate as date, SUM(pm.pageViews) as views, SUM(pm.uniqueVisitors) as visitors " +
           "FROM PostMetrics pm WHERE pm.metricDate >= :startDate " +
           "GROUP BY pm.metricDate ORDER BY pm.metricDate DESC")
    List<Object[]> getDailyStatsGlobal(@Param("startDate") LocalDate startDate);
}
