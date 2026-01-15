package com.blog.store.service;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.entity.Category;
import com.blog.store.domain.entity.PublicFile;
import com.blog.store.dto.request.CreateCategoryRequest;
import com.blog.store.dto.request.UpdateCategoryRequest;
import com.blog.store.dto.response.CategoryResponse;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.exception.ResourceNotFoundException;
import com.blog.store.mapper.CategoryMapper;
import com.blog.store.repository.BlogRepository;
import com.blog.store.repository.CategoryRepository;
import com.blog.store.repository.PublicFileRepository;
import com.blog.store.util.SlugUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final CategoryMapper categoryMapper;
    private final BlogRepository blogRepository;
    private final PublicFileRepository publicFileRepository;
    private final FileService fileService;

    @Transactional(readOnly = true)
    public List<CategoryResponse> getActiveCategoriesForPosts(String blogSlug) {
        return categoryRepository.findActiveForPostsByBlogSlug(blogSlug)
                .stream()
                .map(cat -> categoryMapper.toResponseWithPostCount(cat, (long) cat.getPosts().size()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getActiveCategoriesForProducts(String blogSlug) {
        return categoryRepository.findActiveForProductsByBlogSlug(blogSlug)
                .stream()
                .map(cat -> categoryMapper.toResponseWithPostCount(cat, (long) cat.getPosts().size()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getActiveCategories(String blogSlug) {
        return categoryRepository.findActiveByBlogSlug(blogSlug)
                .stream()
                .map(cat -> categoryMapper.toResponseWithPostCount(cat, (long) cat.getPosts().size()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getFeaturedCategories(String blogSlug) {
        return categoryRepository.findFeaturedByBlogSlug(blogSlug)
                .stream()
                .map(cat -> categoryMapper.toResponseWithPostCount(cat, (long) cat.getPosts().size()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public CategoryResponse getCategoryBySlug(String blogSlug, String categorySlug) {
        Category category = categoryRepository.findByBlogSlugAndSlug(blogSlug, categorySlug)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada: " + categorySlug));
        return categoryMapper.toResponseWithPostCount(category, (long) category.getPosts().size());
    }

    @Transactional(readOnly = true)
    public CategoryResponse getCategoryById(UUID blogId, UUID categoryId) {
        Category category = categoryRepository.findByBlogIdAndId(blogId, categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada: " + categoryId));
        return categoryMapper.toResponseWithPostCount(category, (long) category.getPosts().size());
    }

    @Transactional(readOnly = true)
    public PageResponse<CategoryResponse> getAllCategories(UUID blogId, int page, int size) {
        return getAllCategories(blogId, null, null, page, size);
    }

    @Transactional(readOnly = true)
    public PageResponse<CategoryResponse> getAllCategories(UUID blogId, Boolean forPosts, Boolean forProducts, int page, int size) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Category> categoryPage;
        
        if (Boolean.TRUE.equals(forPosts) && Boolean.TRUE.equals(forProducts)) {
            categoryPage = categoryRepository.findByBlogIdAndForPostsOrForProducts(blogId, pageable);
        } else if (Boolean.TRUE.equals(forPosts)) {
            categoryPage = categoryRepository.findByBlogIdAndForPostsTrue(blogId, pageable);
        } else if (Boolean.TRUE.equals(forProducts)) {
            categoryPage = categoryRepository.findByBlogIdAndForProductsTrue(blogId, pageable);
        } else {
            categoryPage = categoryRepository.findByBlogId(blogId, pageable);
        }

        List<CategoryResponse> content = categoryPage.getContent().stream()
                .map(cat -> categoryMapper.toResponseWithPostCount(cat, (long) cat.getPosts().size()))
                .collect(Collectors.toList());

        return PageResponse.<CategoryResponse>builder()
                .content(content)
                .totalElements(categoryPage.getTotalElements())
                .totalPages(categoryPage.getTotalPages())
                .page(page)
                .size(size)
                .first(categoryPage.isFirst())
                .last(categoryPage.isLast())
                .build();
    }

    @Transactional
    public CategoryResponse createCategory(UUID blogId, CreateCategoryRequest request) {
        Blog blog = blogRepository.findById(blogId)
                .orElseThrow(() -> new ResourceNotFoundException("Blog não encontrado"));

        String slug = request.getSlug();
        if (slug == null || slug.isBlank()) {
            slug = SlugUtils.generateSlug(request.getName());
        }

        // Ensure unique slug
        String baseSlug = slug;
        int counter = 1;
        while (categoryRepository.existsByBlogIdAndSlug(blogId, slug)) {
            slug = baseSlug + "-" + counter++;
        }

        Category category = categoryMapper.toEntity(request);
        category.setBlog(blog);
        category.setSlug(slug);

        if (request.getImageId() != null) {
            PublicFile image = publicFileRepository.findById(request.getImageId())
                    .orElseThrow(() -> new ResourceNotFoundException("Imagem não encontrada"));
            category.setImage(image);
        }

        category = categoryRepository.save(category);
        return categoryMapper.toResponse(category);
    }

    @Transactional
    public CategoryResponse updateCategory(UUID blogId, UUID categoryId, UpdateCategoryRequest request) {
        Category category = categoryRepository.findByBlogIdAndId(blogId, categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada"));

        // Track old image for potential deletion
        UUID oldImageId = category.getImage() != null ? category.getImage().getFileId() : null;
        boolean shouldDeleteOldImage = false;

        if (request.getName() != null) {
            category.setName(request.getName());
        }

        if (request.getSlug() != null && !request.getSlug().isBlank()) {
            if (!request.getSlug().equals(category.getSlug()) && 
                categoryRepository.existsByBlogIdAndSlug(blogId, request.getSlug())) {
                throw new IllegalArgumentException("Slug já existe: " + request.getSlug());
            }
            category.setSlug(request.getSlug());
        }

        if (request.getDescription() != null) {
            category.setDescription(request.getDescription());
        }

        if (request.getIcon() != null) {
            category.setIcon(request.getIcon());
        }

        if (request.getColor() != null) {
            category.setColor(request.getColor());
        }

        // Handle image removal
        if (Boolean.TRUE.equals(request.getRemoveImage())) {
            category.setImage(null);
            shouldDeleteOldImage = oldImageId != null;
        } else if (request.getImageId() != null) {
            // Handle image change
            if (!request.getImageId().equals(oldImageId)) {
                PublicFile image = publicFileRepository.findById(request.getImageId())
                        .orElseThrow(() -> new ResourceNotFoundException("Imagem não encontrada"));
                category.setImage(image);
                shouldDeleteOldImage = oldImageId != null;
            }
        }

        if (request.getDisplayOrder() != null) {
            category.setDisplayOrder(request.getDisplayOrder());
        }

        if (request.getActive() != null) {
            category.setActive(request.getActive());
        }

        if (request.getFeatured() != null) {
            category.setFeatured(request.getFeatured());
        }

        if (request.getForPosts() != null) {
            category.setForPosts(request.getForPosts());
        }

        if (request.getForProducts() != null) {
            category.setForProducts(request.getForProducts());
        }

        category = categoryRepository.save(category);

        // Delete old image after successful save
        if (shouldDeleteOldImage) {
            try {
                fileService.deleteFile(oldImageId);
                log.info("Imagem antiga da categoria deletada: {}", oldImageId);
            } catch (Exception e) {
                log.warn("Falha ao deletar imagem antiga da categoria: {}", oldImageId, e);
            }
        }

        return categoryMapper.toResponseWithPostCount(category, (long) category.getPosts().size());
    }

    @Transactional
    public void deleteCategory(UUID blogId, UUID categoryId) {
        Category category = categoryRepository.findByBlogIdAndId(blogId, categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Categoria não encontrada"));
        
        // Track image for deletion
        UUID imageId = category.getImage() != null ? category.getImage().getFileId() : null;
        
        // Remove all posts from this category before deleting
        category.getPosts().forEach(post -> post.getCategories().remove(category));
        
        categoryRepository.delete(category);
        
        // Delete associated image after category is deleted
        if (imageId != null) {
            try {
                fileService.deleteFile(imageId);
                log.info("Imagem da categoria deletada: {}", imageId);
            } catch (Exception e) {
                log.warn("Falha ao deletar imagem da categoria: {}", imageId, e);
            }
        }
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> getPopularCategories(String blogSlug, int limit) {
        Pageable pageable = PageRequest.of(0, limit);
        return categoryRepository.findPopularByBlogSlug(blogSlug, pageable)
                .stream()
                .map(cat -> categoryMapper.toResponseWithPostCount(cat, (long) cat.getPosts().size()))
                .collect(Collectors.toList());
    }
}
