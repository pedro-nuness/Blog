package com.blog.store.repository;

import com.blog.store.domain.entity.PostProduct;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PostProductRepository extends JpaRepository<PostProduct, UUID> {

    @Query("SELECT pp FROM PostProduct pp JOIN FETCH pp.product WHERE pp.post.id = :postId ORDER BY pp.position")
    List<PostProduct> findByPostIdOrderByPosition(@Param("postId") UUID postId);

    @Query("SELECT pp FROM PostProduct pp JOIN FETCH pp.product p WHERE pp.post.id = :postId AND p.active = true ORDER BY pp.position")
    List<PostProduct> findActiveByPostIdOrderByPosition(@Param("postId") UUID postId);

    Optional<PostProduct> findByPostIdAndProductId(UUID postId, UUID productId);

    boolean existsByPostIdAndProductId(UUID postId, UUID productId);

    void deleteByPostIdAndProductId(UUID postId, UUID productId);

    long countByPostId(UUID postId);

    @Query("SELECT pp FROM PostProduct pp JOIN FETCH pp.product WHERE pp.post.blog.slug = :blogSlug AND pp.post.slug = :postSlug ORDER BY pp.position")
    List<PostProduct> findByBlogSlugAndPostSlug(@Param("blogSlug") String blogSlug, @Param("postSlug") String postSlug);
}
