package com.blog.store.service;

import com.blog.store.domain.entity.Blog;
import com.blog.store.domain.enums.BlogStatus;
import com.blog.store.repository.BlogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Service to resolve Blog by domain name.
 * The domain is passed via X-Blog-Domain header from Nginx.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BlogDomainResolver {

    private final BlogRepository blogRepository;

    /**
     * Resolve blog by domain name.
     * Strips protocol (http/https) and www prefix before matching.
     * 
     * @param domain The domain from X-Blog-Domain or Host header
     * @return Optional containing the Blog if found
     */
    @Cacheable(value = "blog-domain", key = "#domain", unless = "#result == null")
    public Optional<Blog> resolveBlogByDomain(String domain) {
        if (domain == null || domain.isBlank()) {
            log.warn("Empty domain provided for blog resolution");
            return Optional.empty();
        }

        // Clean the domain: remove protocol and www
        String cleanDomain = cleanDomain(domain);
        log.debug("Resolving blog for domain: {} (cleaned: {})", domain, cleanDomain);

        // Try to find by domain match
        Optional<Blog> blog = blogRepository.findByDomain(cleanDomain);
        
        if (blog.isPresent()) {
            log.debug("Found blog '{}' for domain '{}'", blog.get().getSlug(), cleanDomain);
        } else {
            log.warn("No blog found for domain: {}", cleanDomain);
        }

        return blog;
    }

    /**
     * Get blog slug from domain.
     * Returns default slug if not found.
     * 
     * @param domain The domain from request
     * @param defaultSlug Fallback slug if not found
     * @return The blog slug
     */
    public String getSlugFromDomain(String domain, String defaultSlug) {
        return resolveBlogByDomain(domain)
                .map(Blog::getSlug)
                .orElse(defaultSlug);
    }

    /**
     * Clean domain by removing protocol, www prefix, and port.
     */
    private String cleanDomain(String domain) {
        String cleaned = domain.toLowerCase().trim();
        
        // Remove protocol
        if (cleaned.startsWith("https://")) {
            cleaned = cleaned.substring(8);
        } else if (cleaned.startsWith("http://")) {
            cleaned = cleaned.substring(7);
        }
        
        // Remove www prefix
        if (cleaned.startsWith("www.")) {
            cleaned = cleaned.substring(4);
        }
        
        // Remove port if present
        int portIndex = cleaned.indexOf(':');
        if (portIndex > 0) {
            cleaned = cleaned.substring(0, portIndex);
        }
        
        // Remove trailing slash
        if (cleaned.endsWith("/")) {
            cleaned = cleaned.substring(0, cleaned.length() - 1);
        }
        
        return cleaned;
    }
}
