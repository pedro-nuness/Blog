package com.blog.store.config;

import com.blog.store.exception.RateLimitException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@Component
@Order(1)
@Slf4j
public class RateLimitFilter extends OncePerRequestFilter {

    private final Map<String, RateLimitEntry> requestCounts = new ConcurrentHashMap<>();
    
    @Value("${rate.limit.requests:100}")
    private int maxRequests;
    
    @Value("${rate.limit.window.seconds:60}")
    private int windowSeconds;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        
        String path = request.getRequestURI();
        
        // Only rate limit public API endpoints
        if (!path.startsWith("/api/v1/")) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = getClientIpAddress(request);
        String key = clientIp + ":" + getEndpointGroup(path);

        RateLimitEntry entry = requestCounts.compute(key, (k, v) -> {
            if (v == null || v.isExpired(windowSeconds)) {
                return new RateLimitEntry();
            }
            return v;
        });

        int currentCount = entry.incrementAndGet();

        // Add rate limit headers
        response.setHeader("X-RateLimit-Limit", String.valueOf(maxRequests));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, maxRequests - currentCount)));
        response.setHeader("X-RateLimit-Reset", String.valueOf(entry.getResetTime(windowSeconds)));

        if (currentCount > maxRequests) {
            log.warn("Rate limit exceeded for IP: {} on endpoint: {}", clientIp, path);
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(
                "{\"status\":429,\"error\":\"Too Many Requests\",\"message\":\"Limite de requisições excedido. Tente novamente em alguns segundos.\",\"timestamp\":\"" + Instant.now() + "\"}"
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String getEndpointGroup(String path) {
        // Group endpoints by their base path for rate limiting
        if (path.contains("/posts")) return "posts";
        if (path.contains("/categories")) return "categories";
        if (path.contains("/contact")) return "contact";
        if (path.contains("/files")) return "files";
        return "general";
    }

    private String getClientIpAddress(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0].trim();
        }
        String xRealIp = request.getHeader("X-Real-IP");
        if (xRealIp != null && !xRealIp.isEmpty()) {
            return xRealIp;
        }
        return request.getRemoteAddr();
    }

    private static class RateLimitEntry {
        private final AtomicInteger count = new AtomicInteger(0);
        private final long createdAt = System.currentTimeMillis();

        int incrementAndGet() {
            return count.incrementAndGet();
        }

        boolean isExpired(int windowSeconds) {
            return System.currentTimeMillis() - createdAt > windowSeconds * 1000L;
        }

        long getResetTime(int windowSeconds) {
            return (createdAt + windowSeconds * 1000L) / 1000;
        }
    }

    // Cleanup old entries periodically
    @jakarta.annotation.PostConstruct
    public void startCleanupTask() {
        Thread cleanupThread = new Thread(() -> {
            while (true) {
                try {
                    Thread.sleep(60000); // Cleanup every minute
                    requestCounts.entrySet().removeIf(entry -> entry.getValue().isExpired(windowSeconds * 2));
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        }, "rate-limit-cleanup");
        cleanupThread.setDaemon(true);
        cleanupThread.start();
    }
}
