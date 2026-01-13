package com.blog.store.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "analytics_events", indexes = {
    @Index(name = "idx_analytics_post", columnList = "post_id"),
    @Index(name = "idx_analytics_blog", columnList = "blog_id"),
    @Index(name = "idx_analytics_created", columnList = "created_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnalyticsEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "blog_id", nullable = false)
    private UUID blogId;

    @Column(name = "post_id")
    private UUID postId;

    @Column(name = "event_type", nullable = false, length = 50)
    private String eventType;

    @Column(name = "user_agent", length = 1000)
    private String userAgent;

    @Column(length = 500)
    private String referrer;

    @Column(name = "ip_hash", length = 64)
    private String ipHash;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "utm_params", columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, String> utmParams = new HashMap<>();

    @Column(name = "time_on_page")
    private Integer timeOnPage;

    @Column(name = "scroll_percentage")
    private Integer scrollPercentage;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
    }
}
