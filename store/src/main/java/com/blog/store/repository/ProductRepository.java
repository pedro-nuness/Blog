package com.blog.store.repository;

import com.blog.store.domain.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProductRepository extends JpaRepository<Product, UUID> {

    Page<Product> findByBlogIdAndActiveTrue(UUID blogId, Pageable pageable);

    Page<Product> findByBlogId(UUID blogId, Pageable pageable);

    List<Product> findByBlogIdAndActiveTrue(UUID blogId);

    Optional<Product> findByIdAndBlogId(UUID id, UUID blogId);

    @Query("SELECT p FROM Product p WHERE p.blog.slug = :blogSlug AND p.active = true")
    List<Product> findActiveByBlogSlug(@Param("blogSlug") String blogSlug);

    @Query("SELECT p FROM Product p WHERE p.blog.slug = :blogSlug")
    Page<Product> findByBlogSlug(@Param("blogSlug") String blogSlug, Pageable pageable);

    @Query("SELECT p FROM Product p WHERE p.blog.id = :blogId AND (LOWER(p.name) LIKE :search OR LOWER(p.brand) LIKE :search OR LOWER(p.category) LIKE :search)")
    Page<Product> searchByBlogId(@Param("blogId") UUID blogId, @Param("search") String search, Pageable pageable);

    @Query("SELECT p FROM Product p WHERE p.blog.id = :blogId AND p.active = true AND (LOWER(p.name) LIKE :search OR LOWER(p.brand) LIKE :search OR LOWER(p.category) LIKE :search)")
    Page<Product> searchByBlogIdAndActiveTrue(@Param("blogId") UUID blogId, @Param("search") String search, Pageable pageable);

    long countByBlogId(UUID blogId);

    long countByBlogIdAndActiveTrue(UUID blogId);

    long countByActiveTrue();
}
