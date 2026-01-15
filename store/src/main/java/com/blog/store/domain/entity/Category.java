package com.blog.store.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "categories", indexes = {
    @Index(name = "idx_category_blog_slug", columnList = "blog_id, slug", unique = true),
    @Index(name = "idx_category_active", columnList = "active"),
    @Index(name = "idx_category_display_order", columnList = "display_order"),
    @Index(name = "idx_category_for_posts", columnList = "for_posts"),
    @Index(name = "idx_category_for_products", columnList = "for_products")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "blog_id", nullable = false)
    private Blog blog;

    @Column(name = "for_posts", nullable = false)
    @Builder.Default
    private Boolean forPosts = true;

    @Column(name = "for_products", nullable = false)
    @Builder.Default
    private Boolean forProducts = false;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 100)
    private String slug;

    @Column(length = 500)
    private String description;

    @Column(length = 50)
    private String icon;

    @Column(length = 7)
    private String color;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "image_id")
    private PublicFile image;

    @Column(name = "display_order")
    @Builder.Default
    private Integer displayOrder = 0;

    @Column(nullable = false)
    @Builder.Default
    private Boolean active = true;

    @Column(name = "featured")
    @Builder.Default
    private Boolean featured = false;

    @ManyToMany(mappedBy = "categories")
    @Builder.Default
    private Set<Post> posts = new HashSet<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
        updatedAt = Instant.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
