package com.blog.store.service;

import com.blog.store.domain.entity.PublicFile;
import com.blog.store.domain.entity.Store;
import com.blog.store.dto.request.CreateStoreRequest;
import com.blog.store.dto.request.UpdateStoreRequest;
import com.blog.store.dto.response.StoreResponse;
import com.blog.store.exception.ResourceAlreadyExistsException;
import com.blog.store.exception.ResourceNotFoundException;
import com.blog.store.mapper.StoreMapper;
import com.blog.store.repository.PublicFileRepository;
import com.blog.store.repository.StoreRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class StoreService {

    private final StoreRepository storeRepository;
    private final PublicFileRepository publicFileRepository;
    private final StoreMapper storeMapper;

    @Transactional
    public StoreResponse createStore(CreateStoreRequest request) {
        if (storeRepository.existsBySlug(request.slug())) {
            throw new ResourceAlreadyExistsException("Store", "slug", request.slug());
        }

        Store store = Store.builder()
                .slug(request.slug())
                .name(request.name())
                .logoUrl(request.logoUrl())
                .baseUrl(request.baseUrl())
                .color(request.color())
                .active(request.active() != null ? request.active() : true)
                .displayOrder(request.displayOrder() != null ? request.displayOrder() : 0)
                .build();

        Store savedStore = storeRepository.save(store);
        log.info("Created store '{}'", savedStore.getName());
        return storeMapper.toResponse(savedStore);
    }

    @Transactional(readOnly = true)
    public List<StoreResponse> getAllStores() {
        return storeRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(storeMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<StoreResponse> getActiveStores() {
        return storeRepository.findByActiveOrderByDisplayOrderAsc(true).stream()
                .map(storeMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public StoreResponse getStore(UUID storeId) {
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store", "id", storeId));
        return storeMapper.toResponse(store);
    }

    @Transactional(readOnly = true)
    public StoreResponse getStoreBySlug(String slug) {
        Store store = storeRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Store", "slug", slug));
        return storeMapper.toResponse(store);
    }

    @Transactional
    public StoreResponse updateStore(UUID storeId, UpdateStoreRequest request) {
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store", "id", storeId));

        if (request.slug() != null && !request.slug().equals(store.getSlug())) {
            if (storeRepository.existsBySlug(request.slug())) {
                throw new ResourceAlreadyExistsException("Store", "slug", request.slug());
            }
            store.setSlug(request.slug());
        }
        if (request.name() != null) {
            store.setName(request.name());
        }
        if (request.logoUrl() != null) {
            store.setLogoUrl(request.logoUrl());
        }
        if (request.baseUrl() != null) {
            store.setBaseUrl(request.baseUrl());
        }
        if (request.color() != null) {
            store.setColor(request.color());
        }
        if (request.active() != null) {
            store.setActive(request.active());
        }
        if (request.displayOrder() != null) {
            store.setDisplayOrder(request.displayOrder());
        }

        Store updatedStore = storeRepository.save(store);
        log.info("Updated store '{}'", storeId);
        return storeMapper.toResponse(updatedStore);
    }

    @Transactional
    public void deleteStore(UUID storeId) {
        Store store = storeRepository.findById(storeId)
                .orElseThrow(() -> new ResourceNotFoundException("Store", "id", storeId));
        storeRepository.delete(store);
        log.info("Deleted store '{}'", storeId);
    }
}
