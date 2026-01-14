package com.blog.store.service;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.enums.BlogStatus;
import com.blog.store.dto.request.CreateBlogRequest;
import com.blog.store.dto.request.UpdateBlogRequest;
import com.blog.store.dto.response.BlogConfigResponse;
import com.blog.store.dto.response.BlogResponse;
import com.blog.store.exception.ResourceAlreadyExistsException;
import com.blog.store.exception.ResourceNotFoundException;
import com.blog.store.mapper.BlogMapper;
import com.blog.store.repository.BlogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class BlogService {

    private final BlogRepository blogRepository;
    private final BlogMapper blogMapper;
    private final VariableService variableService;

    @Transactional
    public BlogResponse createBlog(CreateBlogRequest request) {
        if (blogRepository.existsBySlug(request.getSlug())) {
            throw new ResourceAlreadyExistsException("Blog", "slug", request.getSlug());
        }

        Blog blog = blogMapper.toEntity(request);
        Blog savedBlog = blogRepository.save(blog);
        
        // Copy global variables to this blog (white-label theme)
        variableService.copyGlobalVariablesToBlog(savedBlog.getId());
        
        log.info("Created new blog with slug: {}", savedBlog.getSlug());
        return blogMapper.toResponse(savedBlog);
    }

    @Transactional(readOnly = true)
    public BlogResponse getBlogById(UUID id) {
        Blog blog = findBlogById(id);
        return blogMapper.toResponse(blog);
    }

    @Transactional(readOnly = true)
    public BlogResponse getBlogBySlug(String slug) {
        Blog blog = findBlogBySlug(slug);
        return blogMapper.toResponse(blog);
    }

    @Cacheable(value = "blog-config", key = "#slug")
    @Transactional(readOnly = true)
    public BlogConfigResponse getBlogConfig(String slug) {
        Blog blog = findBlogBySlug(slug);
        
        if (blog.getStatus() != BlogStatus.ACTIVE) {
            throw new ResourceNotFoundException("Blog", "slug", slug);
        }

        Map<String, String> mergedVariables = variableService.getMergedVariablesForBlog(blog.getId());
        return blogMapper.toConfigResponse(blog, mergedVariables);
    }

    @Transactional(readOnly = true)
    public List<BlogResponse> getAllBlogs() {
        return blogRepository.findAll().stream()
                .map(blogMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<BlogResponse> getActiveBlogs() {
        return blogRepository.findByStatus(BlogStatus.ACTIVE).stream()
                .map(blogMapper::toResponse)
                .collect(Collectors.toList());
    }

    @CacheEvict(value = "blog-config", key = "#slug")
    @Transactional
    public BlogResponse updateBlog(String slug, UpdateBlogRequest request) {
        Blog blog = findBlogBySlug(slug);

        if (request.getName() != null) {
            blog.setName(request.getName());
        }
        if (request.getBaseUrl() != null) {
            blog.setBaseUrl(request.getBaseUrl());
        }
        if (request.getStatus() != null) {
            blog.setStatus(BlogStatus.valueOf(request.getStatus().toUpperCase()));
        }

        Blog updatedBlog = blogRepository.save(blog);
        log.info("Updated blog with slug: {}", slug);
        return blogMapper.toResponse(updatedBlog);
    }

    @CacheEvict(value = "blog-config", key = "#slug")
    @Transactional
    public void updateThemeConfig(String slug, Map<String, Object> themeConfig) {
        Blog blog = findBlogBySlug(slug);
        blog.setThemeConfig(themeConfig);
        blogRepository.save(blog);
        log.info("Updated theme config for blog: {}", slug);
    }

    @CacheEvict(value = "blog-config", key = "#slug")
    @Transactional
    public void deleteBlog(String slug) {
        Blog blog = findBlogBySlug(slug);
        blogRepository.delete(blog);
        log.info("Deleted blog with slug: {}", slug);
    }

    public Blog findBlogById(UUID id) {
        return blogRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blog", "id", id));
    }

    public Blog findBlogBySlug(String slug) {
        return blogRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Blog", "slug", slug));
    }

    public List<String> getAllActiveBaseUrls() {
        return blogRepository.findAllActiveBaseUrls();
    }
}
