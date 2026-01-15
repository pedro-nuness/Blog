package com.blog.store.service;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.entity.Category;
import com.blog.store.domain.entity.Post;
import com.blog.store.domain.entity.PublicFile;
import com.blog.store.domain.entity.User;
import com.blog.store.domain.enums.PostStatus;
import com.blog.store.dto.request.CreatePostRequest;
import com.blog.store.dto.request.UpdatePostRequest;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.dto.response.PostResponse;
import com.blog.store.dto.response.PostSummaryResponse;
import com.blog.store.exception.ResourceAlreadyExistsException;
import com.blog.store.exception.ResourceNotFoundException;
import com.blog.store.mapper.PostMapper;
import com.blog.store.repository.CategoryRepository;
import com.blog.store.repository.PostRepository;
import com.blog.store.repository.PublicFileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PostService {

    private final PostRepository postRepository;
    private final CategoryRepository categoryRepository;
    private final PublicFileRepository publicFileRepository;
    private final BlogService blogService;
    private final PostMapper postMapper;
    private final FileService fileService;

    @Transactional
    public PostResponse createPost(String blogSlug, CreatePostRequest request, User author) {
        Blog blog = blogService.findBlogBySlug(blogSlug);

        if (postRepository.existsByBlogIdAndSlug(blog.getId(), request.getSlug())) {
            throw new ResourceAlreadyExistsException("Post", "slug", request.getSlug());
        }

        Post post = postMapper.toEntity(request);
        post.setBlog(blog);
        post.setAuthor(author);

        if (request.getFeaturedImageId() != null) {
            PublicFile featuredImage = publicFileRepository.findById(request.getFeaturedImageId())
                    .orElseThrow(() -> new ResourceNotFoundException("File", "id", request.getFeaturedImageId()));
            post.setFeaturedImage(featuredImage);
        }

        // Handle categories
        if (request.getCategoryIds() != null && !request.getCategoryIds().isEmpty()) {
            Set<Category> categories = new HashSet<>();
            for (UUID categoryId : request.getCategoryIds()) {
                Category category = categoryRepository.findById(categoryId)
                        .orElseThrow(() -> new ResourceNotFoundException("Category", "id", categoryId));
                categories.add(category);
            }
            post.setCategories(categories);
        }

        // Auto-set status based on publishedAt
        if (request.getPublishedAt() != null) {
            if (request.getPublishedAt().isAfter(Instant.now())) {
                post.setStatus(PostStatus.SCHEDULED);
            } else {
                post.setStatus(PostStatus.PUBLISHED);
            }
        }

        Post savedPost = postRepository.save(post);
        log.info("Created post '{}' for blog '{}'", savedPost.getSlug(), blogSlug);
        return postMapper.toResponse(savedPost);
    }

    @Cacheable(value = "posts", key = "#blogSlug + ':' + #postSlug")
    @Transactional(readOnly = true)
    public PostResponse getPublishedPost(String blogSlug, String postSlug) {
        Post post = postRepository.findPublishedPost(blogSlug, postSlug, PostStatus.PUBLISHED, Instant.now())
                .orElseThrow(() -> new ResourceNotFoundException("Post", "slug", postSlug));
        return postMapper.toResponse(post);
    }

    @Transactional(readOnly = true)
    public PostResponse getPostForAdmin(String blogSlug, String postSlug) {
        Post post = postRepository.findByBlogSlugAndSlug(blogSlug, postSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "slug", postSlug));
        return postMapper.toResponse(post);
    }

    @Cacheable(value = "post-list", key = "#blogSlug + ':' + #page + ':' + #size")
    @Transactional(readOnly = true)
    public PageResponse<PostSummaryResponse> getPublishedPosts(String blogSlug, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "publishedAt"));
        Page<Post> postPage = postRepository.findPublishedPostsByBlogSlug(blogSlug, PostStatus.PUBLISHED, Instant.now(), pageable);

        log.info("getPublishedPosts for blog '{}' - Found {} posts", blogSlug, postPage.getTotalElements());

        List<PostSummaryResponse> content = postPage.getContent().stream()
                .map(postMapper::toSummaryResponse)
                .collect(Collectors.toList());

        return PageResponse.<PostSummaryResponse>builder()
                .content(content)
                .page(postPage.getNumber())
                .size(postPage.getSize())
                .totalElements(postPage.getTotalElements())
                .totalPages(postPage.getTotalPages())
                .first(postPage.isFirst())
                .last(postPage.isLast())
                .build();
    }

    @Transactional(readOnly = true)
    public PageResponse<PostSummaryResponse> searchPublishedPosts(String blogSlug, String query, UUID categoryId, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "publishedAt"));
        Page<Post> postPage;
        
        String searchTerm = query != null && !query.isBlank() ? "%" + query.toLowerCase() + "%" : null;
        
        if (categoryId != null && searchTerm != null) {
            // Search with category filter
            postPage = postRepository.searchPublishedPostsByCategory(
                blogSlug, PostStatus.PUBLISHED, Instant.now(), categoryId, searchTerm, pageable);
        } else if (categoryId != null) {
            // Category filter only
            postPage = postRepository.findPublishedPostsByCategory(
                blogSlug, PostStatus.PUBLISHED, Instant.now(), categoryId, pageable);
        } else if (searchTerm != null) {
            // Search only
            postPage = postRepository.searchPublishedPosts(
                blogSlug, PostStatus.PUBLISHED, Instant.now(), searchTerm, pageable);
        } else {
            // No filters - return all
            postPage = postRepository.findPublishedPostsByBlogSlug(
                blogSlug, PostStatus.PUBLISHED, Instant.now(), pageable);
        }

        log.info("searchPublishedPosts for blog '{}' with query='{}' categoryId={} - Found {} posts", 
                 blogSlug, query, categoryId, postPage.getTotalElements());

        List<PostSummaryResponse> content = postPage.getContent().stream()
                .map(postMapper::toSummaryResponse)
                .collect(Collectors.toList());

        return PageResponse.<PostSummaryResponse>builder()
                .content(content)
                .page(postPage.getNumber())
                .size(postPage.getSize())
                .totalElements(postPage.getTotalElements())
                .totalPages(postPage.getTotalPages())
                .first(postPage.isFirst())
                .last(postPage.isLast())
                .build();
    }

    @Transactional(readOnly = true)
    public PageResponse<PostSummaryResponse> getFeaturedPosts(String blogSlug, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "publishedAt"));
        Page<Post> postPage = postRepository.findFeaturedPostsByBlogSlug(
                blogSlug, PostStatus.PUBLISHED, Instant.now(), pageable);

        log.info("getFeaturedPosts for blog '{}' - Found {} posts", blogSlug, postPage.getTotalElements());

        List<PostSummaryResponse> content = postPage.getContent().stream()
                .map(postMapper::toSummaryResponse)
                .collect(Collectors.toList());

        return PageResponse.<PostSummaryResponse>builder()
                .content(content)
                .page(postPage.getNumber())
                .size(postPage.getSize())
                .totalElements(postPage.getTotalElements())
                .totalPages(postPage.getTotalPages())
                .first(postPage.isFirst())
                .last(postPage.isLast())
                .build();
    }

    @Transactional(readOnly = true)
    public PageResponse<PostResponse> getPostsForAdmin(String blogSlug, int page, int size) {
        Blog blog = blogService.findBlogBySlug(blogSlug);
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Post> postPage = postRepository.findByBlogIdOrderByCreatedAtDesc(blog.getId(), pageable);

        List<PostResponse> content = postPage.getContent().stream()
                .map(postMapper::toResponse)
                .collect(Collectors.toList());

        return PageResponse.<PostResponse>builder()
                .content(content)
                .page(postPage.getNumber())
                .size(postPage.getSize())
                .totalElements(postPage.getTotalElements())
                .totalPages(postPage.getTotalPages())
                .first(postPage.isFirst())
                .last(postPage.isLast())
                .build();
    }

    @CacheEvict(value = {"posts", "post-list"}, allEntries = true, beforeInvocation = false)
    @Transactional
    public PostResponse updatePost(String blogSlug, String postSlug, UpdatePostRequest request) {
        Post post = postRepository.findByBlogSlugAndSlug(blogSlug, postSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "slug", postSlug));

        log.info("Updating post '{}' - Current status: {}, publishedAt: {}", postSlug, post.getStatus(), post.getPublishedAt());

        // Track old featured image for potential deletion
        UUID oldFeaturedImageId = post.getFeaturedImage() != null ? post.getFeaturedImage().getFileId() : null;
        boolean shouldDeleteOldImage = false;

        if (request.getTitle() != null) {
            post.setTitle(request.getTitle());
        }
        if (request.getSlug() != null && !request.getSlug().equals(post.getSlug())) {
            if (postRepository.existsByBlogIdAndSlug(post.getBlog().getId(), request.getSlug())) {
                throw new ResourceAlreadyExistsException("Post", "slug", request.getSlug());
            }
            post.setSlug(request.getSlug());
        }
        if (request.getContent() != null) {
            post.setContent(request.getContent());
        }
        if (request.getExcerpt() != null) {
            post.setExcerpt(request.getExcerpt());
        }
        if (request.getStatus() != null) {
            PostStatus newStatus = PostStatus.valueOf(request.getStatus().toUpperCase());
            PostStatus oldStatus = post.getStatus();
            post.setStatus(newStatus);
            
            // Auto-set publishedAt when transitioning to PUBLISHED
            if (newStatus == PostStatus.PUBLISHED && oldStatus != PostStatus.PUBLISHED) {
                post.setPublishedAt(Instant.now());
            }
        }

        // Handle publishedAt update
        if (request.getPublishedAt() != null) {
            post.setPublishedAt(request.getPublishedAt());
        }
        
        // Ensure PUBLISHED posts always have publishedAt set
        if (post.getStatus() == PostStatus.PUBLISHED && post.getPublishedAt() == null) {
            post.setPublishedAt(Instant.now());
            log.warn("Post '{}' was PUBLISHED but had no publishedAt - setting now", postSlug);
        }
        
        if (request.getSeoMetadata() != null) {
            post.setSeoMetadata(request.getSeoMetadata());
        }

        // Handle featured image removal
        if (Boolean.TRUE.equals(request.getRemoveFeaturedImage())) {
            post.setFeaturedImage(null);
            shouldDeleteOldImage = oldFeaturedImageId != null;
        } else if (request.getFeaturedImageId() != null) {
            // Handle featured image change
            if (!request.getFeaturedImageId().equals(oldFeaturedImageId)) {
                PublicFile featuredImage = publicFileRepository.findById(request.getFeaturedImageId())
                        .orElseThrow(() -> new ResourceNotFoundException("File", "id", request.getFeaturedImageId()));
                post.setFeaturedImage(featuredImage);
                shouldDeleteOldImage = oldFeaturedImageId != null;
            }
        }

        // Handle categories update
        if (request.getCategoryIds() != null) {
            Set<Category> categories = new HashSet<>();
            for (UUID categoryId : request.getCategoryIds()) {
                Category category = categoryRepository.findById(categoryId)
                        .orElseThrow(() -> new ResourceNotFoundException("Category", "id", categoryId));
                categories.add(category);
            }
            post.setCategories(categories);
        }

        Post updatedPost = postRepository.save(post);

        // Delete old featured image after successful save
        if (shouldDeleteOldImage) {
            try {
                fileService.deleteFile(oldFeaturedImageId);
                log.info("Imagem de destaque antiga do post deletada: {}", oldFeaturedImageId);
            } catch (Exception e) {
                log.warn("Falha ao deletar imagem de destaque antiga do post: {}", oldFeaturedImageId, e);
            }
        }

        log.info("Updated post '{}' in blog '{}' - Final status: {}, publishedAt: {}", postSlug, blogSlug, updatedPost.getStatus(), updatedPost.getPublishedAt());
        return postMapper.toResponse(updatedPost);
    }

    @CacheEvict(value = {"posts", "post-list"}, allEntries = true)
    @Transactional
    public PostResponse publishPost(String blogSlug, String postSlug) {
        Post post = postRepository.findByBlogSlugAndSlug(blogSlug, postSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "slug", postSlug));

        post.setStatus(PostStatus.PUBLISHED);
        if (post.getPublishedAt() == null) {
            post.setPublishedAt(Instant.now());
        }

        Post publishedPost = postRepository.save(post);
        log.info("Published post '{}' in blog '{}'", postSlug, blogSlug);
        return postMapper.toResponse(publishedPost);
    }

    @CacheEvict(value = {"posts", "post-list"}, allEntries = true)
    @Transactional
    public void deletePost(String blogSlug, String postSlug) {
        Post post = postRepository.findByBlogSlugAndSlug(blogSlug, postSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "slug", postSlug));
        
        // Track featured image for deletion
        UUID featuredImageId = post.getFeaturedImage() != null ? post.getFeaturedImage().getFileId() : null;
        
        postRepository.delete(post);
        log.info("Deleted post '{}' from blog '{}'", postSlug, blogSlug);
        
        // Delete associated featured image after post is deleted
        if (featuredImageId != null) {
            try {
                fileService.deleteFile(featuredImageId);
                log.info("Imagem de destaque do post deletada: {}", featuredImageId);
            } catch (Exception e) {
                log.warn("Falha ao deletar imagem de destaque do post: {}", featuredImageId, e);
            }
        }
    }

    @Transactional
    public void incrementViewCount(UUID postId) {
        postRepository.incrementViewCount(postId);
    }

    /**
     * Scheduled task to publish scheduled posts.
     * Runs every minute with initial delay to allow Flyway migrations to complete.
     */
    @Scheduled(fixedRate = 60000, initialDelay = 30000)
    @Transactional
    public void publishScheduledPosts() {
        List<Post> scheduledPosts = postRepository.findScheduledPostsToPublish(Instant.now());
        for (Post post : scheduledPosts) {
            post.setStatus(PostStatus.PUBLISHED);
            postRepository.save(post);
            log.info("Auto-published scheduled post: {}", post.getSlug());
        }
    }
}
