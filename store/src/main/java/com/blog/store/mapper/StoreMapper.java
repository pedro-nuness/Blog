package com.blog.store.mapper;

import com.blog.store.domain.entity.ProductLink;
import com.blog.store.domain.entity.Store;
import com.blog.store.dto.response.ProductLinkResponse;
import com.blog.store.dto.response.StoreResponse;
import org.springframework.stereotype.Component;

@Component
public class StoreMapper {

    public StoreResponse toResponse(Store store) {
        String logoUrl = store.getLogoUrl();
        if (logoUrl == null && store.getLogo() != null) {
            logoUrl = "/api/v1/files/" + store.getLogo().getFileId() + "/download";
        }

        return new StoreResponse(
                store.getId(),
                store.getSlug(),
                store.getName(),
                logoUrl,
                store.getBaseUrl(),
                store.getColor(),
                store.getActive(),
                store.getDisplayOrder(),
                store.getCreatedAt(),
                store.getUpdatedAt()
        );
    }

    public ProductLinkResponse toLinkResponse(ProductLink link) {
        return new ProductLinkResponse(
                link.getId(),
                link.getProduct().getId(),
                toResponse(link.getStore()),
                link.getAffiliateUrl(),
                link.getPrice(),
                link.getOriginalPrice(),
                link.getCurrency(),
                link.getActive(),
                link.getIsBestPrice(),
                link.getClickCount(),
                link.getCreatedAt(),
                link.getUpdatedAt()
        );
    }
}
