package com.blog.store.repository;

import com.blog.store.domain.entity.Store;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface StoreRepository extends JpaRepository<Store, UUID> {

    Optional<Store> findBySlug(String slug);

    boolean existsBySlug(String slug);

    List<Store> findByActiveOrderByDisplayOrderAsc(Boolean active);

    List<Store> findAllByOrderByDisplayOrderAsc();
}
