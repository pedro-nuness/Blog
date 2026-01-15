package com.blog.store.mapper;

import com.blog.store.domain.entity.PostProduct;
import com.blog.store.domain.entity.Product;
import com.blog.store.dto.request.CreateProductRequest;
import com.blog.store.dto.response.PostProductResponse;
import com.blog.store.dto.response.ProductLinkResponse;
import com.blog.store.dto.response.ProductResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class ProductMapper {

    private final StoreMapper storeMapper;

    public Product toEntity(CreateProductRequest request) {
        return Product.builder()
                .name(request.getName())
                .description(request.getDescription())
                .imageUrl(request.getImageUrl())
                .brand(request.getBrand())
                .rating(request.getRating())
                .reviewCount(request.getReviewCount())
                .attributes(request.getAttributes() != null ? request.getAttributes() : new java.util.HashMap<>())
                .build();
    }

    public ProductResponse toResponse(Product product) {
        String imageUrl = product.getImageUrl();
        if (imageUrl == null && product.getImage() != null) {
            imageUrl = "/api/v1/files/" + product.getImage().getFileId() + "/download";
        }

        List<ProductLinkResponse> links = product.getLinks() != null
                ? product.getLinks().stream()
                    .map(storeMapper::toLinkResponse)
                    .collect(Collectors.toList())
                : List.of();

        List<ProductResponse.CategorySummary> categories = product.getCategories() != null
                ? product.getCategories().stream()
                    .map(cat -> ProductResponse.CategorySummary.builder()
                            .id(cat.getId())
                            .name(cat.getName())
                            .slug(cat.getSlug())
                            .build())
                    .collect(Collectors.toList())
                : List.of();

        return ProductResponse.builder()
                .id(product.getId())
                .blogSlug(product.getBlog().getSlug())
                .name(product.getName())
                .description(product.getDescription())
                .imageUrl(imageUrl)
                .imageId(product.getImage() != null ? product.getImage().getFileId() : null)
                .brand(product.getBrand())
                .rating(product.getRating())
                .reviewCount(product.getReviewCount())
                .attributes(product.getAttributes())
                .active(product.getActive())
                .links(links)
                .categories(categories)
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .build();
    }

    public PostProductResponse toPostProductResponse(PostProduct postProduct) {
        Product product = postProduct.getProduct();
        String imageUrl = product.getImageUrl();
        if (imageUrl == null && product.getImage() != null) {
            imageUrl = "/api/v1/files/" + product.getImage().getFileId() + "/download";
        }

        List<ProductLinkResponse> links = product.getLinks() != null
                ? product.getLinks().stream()
                    .filter(link -> link.getActive())
                    .map(storeMapper::toLinkResponse)
                    .collect(Collectors.toList())
                : List.of();

        return PostProductResponse.builder()
                .id(postProduct.getId())
                .productId(product.getId())
                .name(product.getName())
                .description(product.getDescription())
                .imageUrl(imageUrl)
                .imageId(product.getImage() != null ? product.getImage().getFileId() : null)
                .brand(product.getBrand())
                .rating(product.getRating())
                .reviewCount(product.getReviewCount())
                .position(postProduct.getPosition())
                .featured(postProduct.getFeatured())
                .customTitle(postProduct.getCustomTitle())
                .customDescription(postProduct.getCustomDescription())
                .links(links)
                .createdAt(postProduct.getCreatedAt())
                .build();
    }
}
