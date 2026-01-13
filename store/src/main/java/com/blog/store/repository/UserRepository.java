package com.blog.store.repository;

import com.blog.store.domain.entity.User;
import com.blog.store.domain.enums.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByRole(UserRole role);

    List<User> findByActiveTrue();

    @Query("SELECT u FROM User u JOIN u.assignedBlogs b WHERE b.id = :blogId")
    List<User> findEditorsByBlogId(@Param("blogId") UUID blogId);

    @Query("SELECT CASE WHEN COUNT(u) > 0 THEN true ELSE false END " +
           "FROM User u JOIN u.assignedBlogs b WHERE u.id = :userId AND b.id = :blogId")
    boolean isUserAssignedToBlog(@Param("userId") UUID userId, @Param("blogId") UUID blogId);
}
