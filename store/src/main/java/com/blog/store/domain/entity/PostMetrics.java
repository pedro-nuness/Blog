package com.blog.store.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "post_metrics", indexes = {
    @Index(name = "idx_metrics_post_date", columnList = "post_id, metric_date", unique = true),
    @Index(name = "idx_metrics_blog", columnList = "blog_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PostMetrics {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "blog_id", nullable = false)
    private UUID blogId;

    @Column(name = "post_id", nullable = false)
    private UUID postId;

    @Column(name = "metric_date", nullable = false)
    private LocalDate metricDate;

    @Column(name = "page_views")
    @Builder.Default
    private Long pageViews = 0L;

    @Column(name = "unique_visitors")
    @Builder.Default
    private Long uniqueVisitors = 0L;

    @Column(name = "avg_time_on_page")
    @Builder.Default
    private Double avgTimeOnPage = 0.0;

    @Column(name = "avg_scroll_percentage")
    @Builder.Default
    private Double avgScrollPercentage = 0.0;

    @Column(name = "bounce_rate")
    @Builder.Default
    private Double bounceRate = 0.0;
}
