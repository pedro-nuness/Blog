package com.blog.store.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "post_products", indexes = {
    @Index(name = "idx_post_product_post", columnList = "post_id"),
    @Index(name = "idx_post_product_product", columnList = "product_id"),
    @Index(name = "idx_post_product_position", columnList = "position")
}, uniqueConstraints = {
    @UniqueConstraint(name = "uk_post_product", columnNames = {"post_id", "product_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PostProduct {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "post_id", nullable = false)
    private Post post;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    @Builder.Default
    private Integer position = 0;

    @Column(nullable = false)
    @Builder.Default
    private Boolean featured = false;

    @Column(length = 500)
    private String customTitle;

    @Column(length = 2000)
    private String customDescription;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
    }
}
