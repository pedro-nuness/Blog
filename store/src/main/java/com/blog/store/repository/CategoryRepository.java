package com.blog.store.repository;

import com.blog.store.domain.entity.Category;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Repository
public interface CategoryRepository extends JpaRepository<Category, UUID> {

    // For Posts - categories where forPosts = true
    @Query("SELECT c FROM Category c WHERE c.blog.slug = :blogSlug AND c.forPosts = true AND c.active = true ORDER BY c.displayOrder ASC, c.name ASC")
    List<Category> findActiveForPostsByBlogSlug(@Param("blogSlug") String blogSlug);

    // For Products - categories where forProducts = true
    @Query("SELECT c FROM Category c WHERE c.blog.slug = :blogSlug AND c.forProducts = true AND c.active = true ORDER BY c.displayOrder ASC, c.name ASC")
    List<Category> findActiveForProductsByBlogSlug(@Param("blogSlug") String blogSlug);

    @Query("SELECT c FROM Category c WHERE c.blog.slug = :blogSlug AND c.active = true ORDER BY c.displayOrder ASC, c.name ASC")
    List<Category> findActiveByBlogSlug(@Param("blogSlug") String blogSlug);

    @Query("SELECT c FROM Category c WHERE c.blog.slug = :blogSlug ORDER BY c.displayOrder ASC, c.name ASC")
    List<Category> findAllByBlogSlug(@Param("blogSlug") String blogSlug);

    @Query("SELECT c FROM Category c WHERE c.blog.slug = :blogSlug AND c.slug = :slug")
    Optional<Category> findByBlogSlugAndSlug(@Param("blogSlug") String blogSlug, @Param("slug") String slug);

    @Query("SELECT c FROM Category c WHERE c.blog.id = :blogId ORDER BY c.displayOrder ASC, c.name ASC")
    Page<Category> findByBlogId(@Param("blogId") UUID blogId, Pageable pageable);

    @Query("SELECT c FROM Category c WHERE c.blog.id = :blogId AND c.forPosts = true ORDER BY c.displayOrder ASC, c.name ASC")
    Page<Category> findByBlogIdAndForPostsTrue(@Param("blogId") UUID blogId, Pageable pageable);

    @Query("SELECT c FROM Category c WHERE c.blog.id = :blogId AND c.forProducts = true ORDER BY c.displayOrder ASC, c.name ASC")
    Page<Category> findByBlogIdAndForProductsTrue(@Param("blogId") UUID blogId, Pageable pageable);

    @Query("SELECT c FROM Category c WHERE c.blog.id = :blogId AND (c.forPosts = true OR c.forProducts = true) ORDER BY c.displayOrder ASC, c.name ASC")
    Page<Category> findByBlogIdAndForPostsOrForProducts(@Param("blogId") UUID blogId, Pageable pageable);

    @Query("SELECT c FROM Category c WHERE c.blog.id = :blogId AND c.id = :categoryId")
    Optional<Category> findByBlogIdAndId(@Param("blogId") UUID blogId, @Param("categoryId") UUID categoryId);

    @Query("SELECT c FROM Category c WHERE c.blog.slug = :blogSlug AND c.featured = true AND c.active = true ORDER BY c.displayOrder ASC")
    List<Category> findFeaturedByBlogSlug(@Param("blogSlug") String blogSlug);

    @Query("SELECT c FROM Category c WHERE c.blog.id = :blogId AND c.slug = :slug")
    Optional<Category> findByBlogIdAndSlug(@Param("blogId") UUID blogId, @Param("slug") String slug);

    @Query("SELECT c FROM Category c JOIN c.posts p WHERE c.blog.slug = :blogSlug AND c.active = true GROUP BY c ORDER BY COUNT(p) DESC")
    List<Category> findPopularByBlogSlug(@Param("blogSlug") String blogSlug, Pageable pageable);

    // For Products - filter by forProducts = true
    @Query("SELECT c FROM Category c WHERE c.blog.id = :blogId AND c.forProducts = true AND c.id IN :ids")
    Set<Category> findByBlogIdForProductsAndIdIn(@Param("blogId") UUID blogId, @Param("ids") Set<UUID> ids);

    @Query("SELECT c FROM Category c WHERE c.blog.id = :blogId AND c.id IN :ids")
    Set<Category> findByBlogIdAndIdIn(@Param("blogId") UUID blogId, @Param("ids") Set<UUID> ids);

    boolean existsByBlogIdAndSlug(UUID blogId, String slug);
}
