package com.blog.store.repository;

import com.blog.store.domain.entity.Post;
import com.blog.store.domain.enums.PostStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PostRepository extends JpaRepository<Post, UUID> {

    Optional<Post> findByBlogIdAndSlug(UUID blogId, String slug);

    Optional<Post> findByBlogSlugAndSlug(String blogSlug, String postSlug);

    Page<Post> findByBlogIdAndStatus(UUID blogId, PostStatus status, Pageable pageable);

    @Query("SELECT p FROM Post p WHERE p.blog.slug = :blogSlug AND p.status = :status " +
           "AND p.publishedAt <= :now")
    Page<Post> findPublishedPostsByBlogSlug(
        @Param("blogSlug") String blogSlug,
        @Param("status") PostStatus status,
        @Param("now") Instant now,
        Pageable pageable
    );

    @Query("SELECT p FROM Post p WHERE p.blog.slug = :blogSlug AND p.slug = :postSlug " +
           "AND p.status = :status AND p.publishedAt <= :now")
    Optional<Post> findPublishedPost(
        @Param("blogSlug") String blogSlug,
        @Param("postSlug") String postSlug,
        @Param("status") PostStatus status,
        @Param("now") Instant now
    );

    @Query("SELECT p FROM Post p WHERE p.status = 'SCHEDULED' AND p.publishedAt <= :now")
    List<Post> findScheduledPostsToPublish(@Param("now") Instant now);

    boolean existsByBlogIdAndSlug(UUID blogId, String slug);

    @Modifying
    @Query("UPDATE Post p SET p.viewCount = p.viewCount + 1 WHERE p.id = :postId")
    void incrementViewCount(@Param("postId") UUID postId);

    @Query("SELECT p FROM Post p WHERE p.blog.id = :blogId ORDER BY p.createdAt DESC")
    Page<Post> findByBlogIdOrderByCreatedAtDesc(@Param("blogId") UUID blogId, Pageable pageable);

    long countByBlogIdAndStatus(UUID blogId, PostStatus status);

    long countByBlogId(UUID blogId);

    long countByStatus(PostStatus status);

    // Top posts by views for a specific blog
    @Query("SELECT p FROM Post p WHERE p.blog.id = :blogId ORDER BY p.viewCount DESC")
    List<Post> findTopPostsByBlogId(@Param("blogId") UUID blogId, Pageable pageable);

    // Top posts by views globally
    @Query("SELECT p FROM Post p ORDER BY p.viewCount DESC")
    List<Post> findTopPosts(Pageable pageable);

    // Total views for a blog
    @Query("SELECT COALESCE(SUM(p.viewCount), 0) FROM Post p WHERE p.blog.id = :blogId")
    long sumViewCountByBlogId(@Param("blogId") UUID blogId);

    // Total views globally
    @Query("SELECT COALESCE(SUM(p.viewCount), 0) FROM Post p")
    long sumTotalViewCount();

    // Search published posts
    @Query("SELECT p FROM Post p WHERE p.blog.slug = :blogSlug AND p.status = :status " +
           "AND p.publishedAt <= :now AND " +
           "(LOWER(p.title) LIKE :search OR LOWER(p.excerpt) LIKE :search)")
    Page<Post> searchPublishedPosts(
        @Param("blogSlug") String blogSlug,
        @Param("status") PostStatus status,
        @Param("now") Instant now,
        @Param("search") String search,
        Pageable pageable
    );

    // Search published posts by category
    @Query("SELECT p FROM Post p JOIN p.categories c WHERE p.blog.slug = :blogSlug " +
           "AND p.status = :status AND p.publishedAt <= :now " +
           "AND c.id = :categoryId " +
           "AND (:search IS NULL OR LOWER(p.title) LIKE :search OR LOWER(p.excerpt) LIKE :search)")
    Page<Post> searchPublishedPostsByCategory(
        @Param("blogSlug") String blogSlug,
        @Param("status") PostStatus status,
        @Param("now") Instant now,
        @Param("categoryId") UUID categoryId,
        @Param("search") String search,
        Pageable pageable
    );

    // Get published posts by category
    @Query("SELECT p FROM Post p JOIN p.categories c WHERE p.blog.slug = :blogSlug " +
           "AND p.status = :status AND p.publishedAt <= :now AND c.id = :categoryId")
    Page<Post> findPublishedPostsByCategory(
        @Param("blogSlug") String blogSlug,
        @Param("status") PostStatus status,
        @Param("now") Instant now,
        @Param("categoryId") UUID categoryId,
        Pageable pageable
    );

    // Get featured published posts
    @Query("SELECT p FROM Post p WHERE p.blog.slug = :blogSlug AND p.status = :status " +
           "AND p.publishedAt <= :now AND p.featured = true")
    Page<Post> findFeaturedPostsByBlogSlug(
        @Param("blogSlug") String blogSlug,
        @Param("status") PostStatus status,
        @Param("now") Instant now,
        Pageable pageable
    );
}
