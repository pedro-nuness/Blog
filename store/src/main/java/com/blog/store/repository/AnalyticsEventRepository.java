package com.blog.store.repository;

import com.blog.store.domain.entity.AnalyticsEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface AnalyticsEventRepository extends JpaRepository<AnalyticsEvent, UUID> {

    List<AnalyticsEvent> findByBlogId(UUID blogId);

    List<AnalyticsEvent> findByPostId(UUID postId);

    @Query("SELECT a FROM AnalyticsEvent a WHERE a.blogId = :blogId AND a.createdAt BETWEEN :start AND :end")
    List<AnalyticsEvent> findByBlogIdAndDateRange(
        @Param("blogId") UUID blogId,
        @Param("start") Instant start,
        @Param("end") Instant end
    );

    @Query("SELECT COUNT(a) FROM AnalyticsEvent a WHERE a.postId = :postId AND a.eventType = 'pageview'")
    long countPageViewsByPostId(@Param("postId") UUID postId);

    @Query("SELECT COUNT(DISTINCT a.ipHash) FROM AnalyticsEvent a WHERE a.postId = :postId AND a.eventType = 'pageview'")
    long countUniqueVisitorsByPostId(@Param("postId") UUID postId);

    @Query("SELECT COUNT(a) FROM AnalyticsEvent a " +
           "WHERE a.postId = :postId AND a.ipHash = :ipHash AND a.eventType = 'pageview' " +
           "AND a.createdAt BETWEEN :start AND :end")
    long countByPostIdAndIpHashAndDateRange(
        @Param("postId") UUID postId,
        @Param("ipHash") String ipHash,
        @Param("start") Instant start,
        @Param("end") Instant end
    );
}
