import { HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID, REQUEST } from '@angular/core';
import { isPlatformBrowser, isPlatformServer } from '@angular/common';
import { environment } from '../../../environments/environment';

/**
 * Interceptor that adds the X-Blog-Domain or X-Blog-Slug header to all API requests.
 * 
 * In local development mode (useDomainResolution = false):
 *   - Sends X-Blog-Slug header with the defaultBlogSlug
 * 
 * In production mode (useDomainResolution = true):
 *   - Sends X-Blog-Domain header for backend to resolve the blog
 *   - On server (SSR): extracts domain from X-Blog-Domain or X-Forwarded-Host headers
 *   - On browser: uses window.location.hostname
 */
export const domainInterceptor: HttpInterceptorFn = (req, next) => {
  const platformId = inject(PLATFORM_ID);
  
  // Only add header for API requests
  if (!req.url.includes('/api/')) {
    return next(req);
  }

  // Local development mode: use fixed blog slug
  if (!environment.useDomainResolution) {
    const domainReq = req.clone({
      setHeaders: {
        'X-Blog-Slug': environment.defaultBlogSlug,
      },
    });
    return next(domainReq);
  }

  // Production mode: use domain-based resolution
  let domain = 'localhost';
  
  if (isPlatformBrowser(platformId)) {
    domain = window.location.hostname;
  } else if (isPlatformServer(platformId)) {
    // On server (SSR), get domain from the original request headers set by nginx
    const request = inject(REQUEST, { optional: true });
    
    // Debug: Log what we're getting
    console.log('[SSR Domain Debug] REQUEST available:', !!request);
    
    if (request) {
      // Check for headers that nginx passes with the original host
      // Priority: X-Blog-Domain > X-Forwarded-Host > Host header
      const blogDomain = request.headers.get('x-blog-domain');
      const forwardedHost = request.headers.get('x-forwarded-host');
      const hostHeader = request.headers.get('host');
      
      console.log('[SSR Domain Debug] Headers:', {
        'x-blog-domain': blogDomain,
        'x-forwarded-host': forwardedHost,
        'host': hostHeader,
        'url': request.url
      });
      
      domain = blogDomain || forwardedHost || hostHeader || 'localhost';
      
      // Remove port if present (e.g., "localhost:4000" -> "localhost")
      if (domain.includes(':')) {
        domain = domain.split(':')[0];
      }
      
      console.log('[SSR Domain Debug] Final domain:', domain);
    }
  }

  // Clone request with the domain header
  const domainReq = req.clone({
    setHeaders: {
      'X-Blog-Domain': domain,
    },
  });

  return next(domainReq);
};
