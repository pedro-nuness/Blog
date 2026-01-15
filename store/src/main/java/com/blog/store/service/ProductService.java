package com.blog.store.service;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.entity.Post;
import com.blog.store.domain.entity.PostProduct;
import com.blog.store.domain.entity.Product;
import com.blog.store.domain.entity.ProductLink;
import com.blog.store.domain.entity.PublicFile;
import com.blog.store.domain.entity.Store;
import com.blog.store.dto.request.AddProductToPostRequest;
import com.blog.store.dto.request.CreateProductLinkRequest;
import com.blog.store.dto.request.CreateProductRequest;
import com.blog.store.dto.request.UpdateProductLinkRequest;
import com.blog.store.dto.request.UpdateProductRequest;
import com.blog.store.dto.response.PageResponse;
import com.blog.store.dto.response.PostProductResponse;
import com.blog.store.dto.response.ProductLinkResponse;
import com.blog.store.dto.response.ProductResponse;
import com.blog.store.exception.ResourceAlreadyExistsException;
import com.blog.store.exception.ResourceNotFoundException;
import com.blog.store.mapper.ProductMapper;
import com.blog.store.mapper.StoreMapper;
import com.blog.store.repository.CategoryRepository;
import com.blog.store.repository.PostProductRepository;
import com.blog.store.repository.PostRepository;
import com.blog.store.repository.ProductLinkRepository;
import com.blog.store.repository.ProductRepository;
import com.blog.store.repository.PublicFileRepository;
import com.blog.store.repository.StoreRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProductService {

    private final ProductRepository productRepository;
    private final PostProductRepository postProductRepository;
    private final PostRepository postRepository;
    private final PublicFileRepository publicFileRepository;
    private final ProductLinkRepository productLinkRepository;
    private final StoreRepository storeRepository;
    private final CategoryRepository categoryRepository;
    private final BlogService blogService;
    private final ProductMapper productMapper;
    private final StoreMapper storeMapper;
    private final FileService fileService;

    // ==================== Product CRUD ====================

    @Transactional
    public ProductResponse createProduct(String blogSlug, CreateProductRequest request) {
        Blog blog = blogService.findBlogBySlug(blogSlug);

        Product product = productMapper.toEntity(request);
        product.setBlog(blog);

        if (request.getImageId() != null) {
            PublicFile image = publicFileRepository.findById(request.getImageId())
                    .orElseThrow(() -> new ResourceNotFoundException("File", "id", request.getImageId()));
            product.setImage(image);
        }

        // Set categories if provided
        if (request.getCategoryIds() != null && !request.getCategoryIds().isEmpty()) {
            Set<com.blog.store.domain.entity.Category> categories = categoryRepository.findByBlogIdAndIdIn(blog.getId(), request.getCategoryIds());
            product.setCategories(categories);
        }

        Product savedProduct = productRepository.save(product);

        // Create product links if provided
        if (request.getLinks() != null && !request.getLinks().isEmpty()) {
            for (CreateProductLinkRequest linkRequest : request.getLinks()) {
                createProductLinkInternal(savedProduct, linkRequest);
            }
        }

        log.info("Created product '{}' for blog '{}'", savedProduct.getName(), blogSlug);
        return productMapper.toResponse(savedProduct);
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> getProducts(String blogSlug, int page, int size, boolean activeOnly, String search) {
        Blog blog = blogService.findBlogBySlug(blogSlug);
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));

        Page<Product> productPage;
        if (search != null && !search.isBlank()) {
            String searchTerm = "%" + search.toLowerCase() + "%";
            productPage = activeOnly
                    ? productRepository.searchByBlogIdAndActiveTrue(blog.getId(), searchTerm, pageable)
                    : productRepository.searchByBlogId(blog.getId(), searchTerm, pageable);
        } else {
            productPage = activeOnly
                    ? productRepository.findByBlogIdAndActiveTrue(blog.getId(), pageable)
                    : productRepository.findByBlogId(blog.getId(), pageable);
        }

        List<ProductResponse> content = productPage.getContent().stream()
                .map(productMapper::toResponse)
                .collect(Collectors.toList());

        return PageResponse.<ProductResponse>builder()
                .content(content)
                .page(productPage.getNumber())
                .size(productPage.getSize())
                .totalElements(productPage.getTotalElements())
                .totalPages(productPage.getTotalPages())
                .first(productPage.isFirst())
                .last(productPage.isLast())
                .build();
    }

    @Transactional(readOnly = true)
    public ProductResponse getProduct(String blogSlug, UUID productId) {
        Blog blog = blogService.findBlogBySlug(blogSlug);
        Product product = productRepository.findByIdAndBlogId(productId, blog.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));
        return productMapper.toResponse(product);
    }

    @Transactional
    public ProductResponse updateProduct(String blogSlug, UUID productId, UpdateProductRequest request) {
        Blog blog = blogService.findBlogBySlug(blogSlug);
        Product product = productRepository.findByIdAndBlogId(productId, blog.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        // Track old image for potential deletion
        UUID oldImageId = product.getImage() != null ? product.getImage().getFileId() : null;
        boolean shouldDeleteOldImage = false;

        if (request.getName() != null) {
            product.setName(request.getName());
        }
        if (request.getDescription() != null) {
            product.setDescription(request.getDescription());
        }
        // Verifica se deve remover a imagem
        if (Boolean.TRUE.equals(request.getRemoveImage())) {
            product.setImage(null);
            product.setImageUrl(null);
            shouldDeleteOldImage = oldImageId != null;
        } else {
            if (request.getImageUrl() != null) {
                product.setImageUrl(request.getImageUrl());
            }
            if (request.getImageId() != null) {
                // Handle image change
                if (!request.getImageId().equals(oldImageId)) {
                    PublicFile image = publicFileRepository.findById(request.getImageId())
                            .orElseThrow(() -> new ResourceNotFoundException("File", "id", request.getImageId()));
                    product.setImage(image);
                    shouldDeleteOldImage = oldImageId != null;
                }
            }
        }
        if (request.getBrand() != null) {
            product.setBrand(request.getBrand());
        }
        if (request.getRating() != null) {
            product.setRating(request.getRating());
        }
        if (request.getReviewCount() != null) {
            product.setReviewCount(request.getReviewCount());
        }
        if (request.getAttributes() != null) {
            product.setAttributes(request.getAttributes());
        }
        if (request.getActive() != null) {
            product.setActive(request.getActive());
        }
        if (request.getCategoryIds() != null) {
            if (request.getCategoryIds().isEmpty()) {
                product.setCategories(new HashSet<>());
            } else {
                Set<com.blog.store.domain.entity.Category> categories = categoryRepository.findByBlogIdAndIdIn(blog.getId(), request.getCategoryIds());
                product.setCategories(categories);
            }
        }

        Product updatedProduct = productRepository.save(product);

        // Delete old image after successful save
        if (shouldDeleteOldImage) {
            try {
                fileService.deleteFile(oldImageId);
                log.info("Imagem antiga do produto deletada: {}", oldImageId);
            } catch (Exception e) {
                log.warn("Falha ao deletar imagem antiga do produto: {}", oldImageId, e);
            }
        }

        log.info("Updated product '{}' in blog '{}'", productId, blogSlug);
        return productMapper.toResponse(updatedProduct);
    }

    @Transactional
    public void deleteProduct(String blogSlug, UUID productId) {
        Blog blog = blogService.findBlogBySlug(blogSlug);
        Product product = productRepository.findByIdAndBlogId(productId, blog.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));
        
        // Track image for deletion
        UUID imageId = product.getImage() != null ? product.getImage().getFileId() : null;
        
        productRepository.delete(product);
        log.info("Deleted product '{}' from blog '{}'", productId, blogSlug);
        
        // Delete associated image after product is deleted
        if (imageId != null) {
            try {
                fileService.deleteFile(imageId);
                log.info("Imagem do produto deletada: {}", imageId);
            } catch (Exception e) {
                log.warn("Falha ao deletar imagem do produto: {}", imageId, e);
            }
        }
    }

    // ==================== Post Products ====================

    @Transactional
    public PostProductResponse addProductToPost(String blogSlug, String postSlug, AddProductToPostRequest request) {
        Post post = postRepository.findByBlogSlugAndSlug(blogSlug, postSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "slug", postSlug));

        Product product = productRepository.findByIdAndBlogId(request.getProductId(), post.getBlog().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", request.getProductId()));

        if (postProductRepository.existsByPostIdAndProductId(post.getId(), product.getId())) {
            throw new ResourceAlreadyExistsException("PostProduct", "productId", request.getProductId());
        }

        PostProduct postProduct = PostProduct.builder()
                .post(post)
                .product(product)
                .position(request.getPosition() != null ? request.getPosition() : 0)
                .featured(Boolean.TRUE.equals(request.getFeatured()))
                .customTitle(request.getCustomTitle())
                .customDescription(request.getCustomDescription())
                .build();

        PostProduct savedPostProduct = postProductRepository.save(postProduct);
        log.info("Added product '{}' to post '{}'", product.getName(), postSlug);
        return productMapper.toPostProductResponse(savedPostProduct);
    }

    @Transactional(readOnly = true)
    public List<PostProductResponse> getPostProducts(String blogSlug, String postSlug) {
        Post post = postRepository.findByBlogSlugAndSlug(blogSlug, postSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "slug", postSlug));

        return postProductRepository.findByPostIdOrderByPosition(post.getId()).stream()
                .map(productMapper::toPostProductResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<PostProductResponse> getPublishedPostProducts(String blogSlug, String postSlug) {
        List<PostProduct> postProducts = postProductRepository.findByBlogSlugAndPostSlug(blogSlug, postSlug);
        return postProducts.stream()
                .filter(pp -> pp.getProduct().getActive())
                .map(productMapper::toPostProductResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public PostProductResponse updatePostProduct(String blogSlug, String postSlug, UUID productId, AddProductToPostRequest request) {
        Post post = postRepository.findByBlogSlugAndSlug(blogSlug, postSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "slug", postSlug));

        PostProduct postProduct = postProductRepository.findByPostIdAndProductId(post.getId(), productId)
                .orElseThrow(() -> new ResourceNotFoundException("PostProduct", "productId", productId));

        if (request.getPosition() != null) {
            postProduct.setPosition(request.getPosition());
        }
        if (request.getFeatured() != null) {
            postProduct.setFeatured(request.getFeatured());
        }
        if (request.getCustomTitle() != null) {
            postProduct.setCustomTitle(request.getCustomTitle());
        }
        if (request.getCustomDescription() != null) {
            postProduct.setCustomDescription(request.getCustomDescription());
        }

        PostProduct updatedPostProduct = postProductRepository.save(postProduct);
        log.info("Updated product '{}' in post '{}'", productId, postSlug);
        return productMapper.toPostProductResponse(updatedPostProduct);
    }

    @Transactional
    public void removeProductFromPost(String blogSlug, String postSlug, UUID productId) {
        Post post = postRepository.findByBlogSlugAndSlug(blogSlug, postSlug)
                .orElseThrow(() -> new ResourceNotFoundException("Post", "slug", postSlug));

        if (!postProductRepository.existsByPostIdAndProductId(post.getId(), productId)) {
            throw new ResourceNotFoundException("PostProduct", "productId", productId);
        }

        postProductRepository.deleteByPostIdAndProductId(post.getId(), productId);
        log.info("Removed product '{}' from post '{}'", productId, postSlug);
    }

    // ==================== Product Links ====================

    private void createProductLinkInternal(Product product, CreateProductLinkRequest request) {
        Store store = storeRepository.findById(request.storeId())
                .orElseThrow(() -> new ResourceNotFoundException("Store", "id", request.storeId()));

        if (productLinkRepository.existsByProductIdAndStoreId(product.getId(), store.getId())) {
            throw new ResourceAlreadyExistsException("ProductLink", "storeId", request.storeId());
        }

        ProductLink link = ProductLink.builder()
                .product(product)
                .store(store)
                .affiliateUrl(request.affiliateUrl())
                .price(request.price())
                .originalPrice(request.originalPrice())
                .currency(request.currency() != null ? request.currency() : "BRL")
                .active(request.active() != null ? request.active() : true)
                .isBestPrice(request.isBestPrice() != null ? request.isBestPrice() : false)
                .build();

        productLinkRepository.save(link);
        product.getLinks().add(link);
    }

    @Transactional
    public ProductLinkResponse addLinkToProduct(String blogSlug, UUID productId, CreateProductLinkRequest request) {
        Blog blog = blogService.findBlogBySlug(blogSlug);
        Product product = productRepository.findByIdAndBlogId(productId, blog.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        Store store = storeRepository.findById(request.storeId())
                .orElseThrow(() -> new ResourceNotFoundException("Store", "id", request.storeId()));

        if (productLinkRepository.existsByProductIdAndStoreId(productId, store.getId())) {
            throw new ResourceAlreadyExistsException("ProductLink", "storeId", request.storeId());
        }

        ProductLink link = ProductLink.builder()
                .product(product)
                .store(store)
                .affiliateUrl(request.affiliateUrl())
                .price(request.price())
                .originalPrice(request.originalPrice())
                .currency(request.currency() != null ? request.currency() : "BRL")
                .active(request.active() != null ? request.active() : true)
                .isBestPrice(request.isBestPrice() != null ? request.isBestPrice() : false)
                .build();

        ProductLink savedLink = productLinkRepository.save(link);
        log.info("Added link to store '{}' for product '{}' in blog '{}'", store.getName(), productId, blogSlug);
        return storeMapper.toLinkResponse(savedLink);
    }

    @Transactional(readOnly = true)
    public List<ProductLinkResponse> getProductLinks(String blogSlug, UUID productId) {
        Blog blog = blogService.findBlogBySlug(blogSlug);
        Product product = productRepository.findByIdAndBlogId(productId, blog.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        return productLinkRepository.findByProductIdOrderByStore_DisplayOrderAsc(productId).stream()
                .map(storeMapper::toLinkResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public ProductLinkResponse updateProductLink(String blogSlug, UUID productId, UUID linkId, UpdateProductLinkRequest request) {
        Blog blog = blogService.findBlogBySlug(blogSlug);
        productRepository.findByIdAndBlogId(productId, blog.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        ProductLink link = productLinkRepository.findById(linkId)
                .orElseThrow(() -> new ResourceNotFoundException("ProductLink", "id", linkId));

        if (!link.getProduct().getId().equals(productId)) {
            throw new ResourceNotFoundException("ProductLink", "id", linkId);
        }

        if (request.storeId() != null && !request.storeId().equals(link.getStore().getId())) {
            Store newStore = storeRepository.findById(request.storeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Store", "id", request.storeId()));
            if (productLinkRepository.existsByProductIdAndStoreId(productId, newStore.getId())) {
                throw new ResourceAlreadyExistsException("ProductLink", "storeId", request.storeId());
            }
            link.setStore(newStore);
        }
        if (request.affiliateUrl() != null) {
            link.setAffiliateUrl(request.affiliateUrl());
        }
        if (request.price() != null) {
            link.setPrice(request.price());
        }
        if (request.originalPrice() != null) {
            link.setOriginalPrice(request.originalPrice());
        }
        if (request.currency() != null) {
            link.setCurrency(request.currency());
        }
        if (request.active() != null) {
            link.setActive(request.active());
        }
        if (request.isBestPrice() != null) {
            link.setIsBestPrice(request.isBestPrice());
        }

        ProductLink updatedLink = productLinkRepository.save(link);
        log.info("Updated link '{}' for product '{}' in blog '{}'", linkId, productId, blogSlug);
        return storeMapper.toLinkResponse(updatedLink);
    }

    @Transactional
    public void removeProductLink(String blogSlug, UUID productId, UUID linkId) {
        Blog blog = blogService.findBlogBySlug(blogSlug);
        productRepository.findByIdAndBlogId(productId, blog.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", productId));

        ProductLink link = productLinkRepository.findById(linkId)
                .orElseThrow(() -> new ResourceNotFoundException("ProductLink", "id", linkId));

        if (!link.getProduct().getId().equals(productId)) {
            throw new ResourceNotFoundException("ProductLink", "id", linkId);
        }

        productLinkRepository.delete(link);
        log.info("Removed link '{}' from product '{}' in blog '{}'", linkId, productId, blogSlug);
    }

    @Transactional
    public void incrementLinkClickCount(UUID linkId) {
        log.info("Incrementing click count for link: {}", linkId);
        productLinkRepository.incrementClickCount(linkId);
    }
}
