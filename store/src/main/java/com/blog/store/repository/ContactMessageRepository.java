package com.blog.store.repository;

import com.blog.store.domain.entity.ContactMessage;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ContactMessageRepository extends JpaRepository<ContactMessage, UUID> {

    @Query("SELECT c FROM ContactMessage c WHERE c.blog.id = :blogId ORDER BY c.createdAt DESC")
    Page<ContactMessage> findByBlogId(@Param("blogId") UUID blogId, Pageable pageable);

    @Query("SELECT c FROM ContactMessage c WHERE c.blog.id = :blogId AND c.status = :status ORDER BY c.createdAt DESC")
    Page<ContactMessage> findByBlogIdAndStatus(@Param("blogId") UUID blogId, @Param("status") String status, Pageable pageable);

    @Query("SELECT c FROM ContactMessage c WHERE c.blog.id = :blogId AND c.id = :messageId")
    Optional<ContactMessage> findByBlogIdAndId(@Param("blogId") UUID blogId, @Param("messageId") UUID messageId);

    @Query("SELECT COUNT(c) FROM ContactMessage c WHERE c.blog.id = :blogId AND c.status = 'PENDING'")
    long countPendingByBlogId(@Param("blogId") UUID blogId);

    @Query("SELECT COUNT(c) FROM ContactMessage c WHERE c.ipAddress = :ipAddress AND c.createdAt > :since")
    long countRecentByIpAddress(@Param("ipAddress") String ipAddress, @Param("since") Instant since);

    @Query("SELECT COUNT(c) FROM ContactMessage c WHERE c.email = :email AND c.createdAt > :since")
    long countRecentByEmail(@Param("email") String email, @Param("since") Instant since);
}
