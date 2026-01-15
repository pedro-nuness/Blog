package com.blog.store.repository;

import com.blog.store.domain.entity.PublicFile;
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
public interface PublicFileRepository extends JpaRepository<PublicFile, UUID> {

    Optional<PublicFile> findByHashSha256(String hashSha256);

    List<PublicFile> findByMimeTypeStartingWith(String mimeTypePrefix);

    Page<PublicFile> findByMimeTypeStartingWith(String mimeTypePrefix, Pageable pageable);

    @Query("SELECT f FROM PublicFile f WHERE LOWER(f.originalName) LIKE :searchTerm")
    Page<PublicFile> searchByOriginalName(@Param("searchTerm") String searchTerm, Pageable pageable);

    @Query("SELECT f FROM PublicFile f WHERE LOWER(f.originalName) LIKE :searchTerm AND f.mimeType LIKE :mimeType")
    Page<PublicFile> searchByOriginalNameAndMimeType(
            @Param("searchTerm") String searchTerm, 
            @Param("mimeType") String mimeType, 
            Pageable pageable);

    @Query("SELECT f FROM PublicFile f WHERE f.uploadedBy.id = :userId ORDER BY f.createdAt DESC")
    List<PublicFile> findByUploadedByIdOrderByCreatedAtDesc(@Param("userId") UUID userId);

    boolean existsByHashSha256(String hashSha256);

    @Query("SELECT SUM(f.sizeBytes) FROM PublicFile f")
    Long getTotalStorageUsed();
}
