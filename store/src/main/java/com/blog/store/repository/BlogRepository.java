package com.blog.store.repository;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.enums.BlogStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BlogRepository extends JpaRepository<Blog, UUID> {

    Optional<Blog> findBySlug(String slug);

    boolean existsBySlug(String slug);

    List<Blog> findByStatus(BlogStatus status);

    @Query("SELECT b FROM Blog b WHERE b.status = :status ORDER BY b.name")
    List<Blog> findActiveBlogs(@Param("status") BlogStatus status);

    @Query("SELECT b.baseUrl FROM Blog b WHERE b.status = 'ACTIVE'")
    List<String> findAllActiveBaseUrls();

    /**
     * Find blog by domain (baseUrl contains the domain)
     * Matches: https://domain.com, http://domain.com, domain.com
     */
    @Query("SELECT b FROM Blog b WHERE b.baseUrl LIKE CONCAT('%', :domain, '%') AND b.status = 'ACTIVE'")
    Optional<Blog> findByDomain(@Param("domain") String domain);

    /**
     * Find blog by exact baseUrl
     */
    Optional<Blog> findByBaseUrlAndStatus(String baseUrl, BlogStatus status);
}
