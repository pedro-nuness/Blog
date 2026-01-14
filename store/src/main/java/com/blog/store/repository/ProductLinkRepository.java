package com.blog.store.repository;

import com.blog.store.domain.entity.ProductLink;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProductLinkRepository extends JpaRepository<ProductLink, UUID> {

    List<ProductLink> findByProductIdAndActiveOrderByStore_DisplayOrderAsc(UUID productId, Boolean active);

    List<ProductLink> findByProductIdOrderByStore_DisplayOrderAsc(UUID productId);

    Optional<ProductLink> findByProductIdAndStoreId(UUID productId, UUID storeId);

    boolean existsByProductIdAndStoreId(UUID productId, UUID storeId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE ProductLink pl SET pl.clickCount = pl.clickCount + 1 WHERE pl.id = :id")
    void incrementClickCount(@Param("id") UUID id);

    @Query("SELECT pl FROM ProductLink pl WHERE pl.product.id = :productId AND pl.isBestPrice = true")
    Optional<ProductLink> findBestPriceByProductId(@Param("productId") UUID productId);

    void deleteByProductId(UUID productId);

    // Total clicks for a blog
    @Query("SELECT COALESCE(SUM(pl.clickCount), 0) FROM ProductLink pl WHERE pl.product.blog.id = :blogId")
    long sumClickCountByBlogId(@Param("blogId") UUID blogId);

    // Total clicks globally
    @Query("SELECT COALESCE(SUM(pl.clickCount), 0) FROM ProductLink pl")
    long sumTotalClickCount();

    // Top products by clicks for a blog
    @Query("SELECT pl.product, SUM(pl.clickCount) as totalClicks FROM ProductLink pl " +
           "WHERE pl.product.blog.id = :blogId GROUP BY pl.product ORDER BY totalClicks DESC")
    List<Object[]> findTopProductsByBlogId(@Param("blogId") UUID blogId, org.springframework.data.domain.Pageable pageable);

    // Top products by clicks globally
    @Query("SELECT pl.product, SUM(pl.clickCount) as totalClicks FROM ProductLink pl " +
           "GROUP BY pl.product ORDER BY totalClicks DESC")
    List<Object[]> findTopProducts(org.springframework.data.domain.Pageable pageable);
}
