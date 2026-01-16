import { HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from '../../../environments/environment';

/**
 * Interceptor that adds the X-Blog-Domain or X-Blog-Slug header to all API requests.
 * 
 * In local development mode (useDomainResolution = false):
 *   - Sends X-Blog-Slug header with the defaultBlogSlug
 * 
 * In production mode (useDomainResolution = true):
 *   - Sends X-Blog-Domain header for backend to resolve the blog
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
  }

  // Clone request with the domain header
  const domainReq = req.clone({
    setHeaders: {
      'X-Blog-Domain': domain,
    },
  });

  return next(domainReq);
};
