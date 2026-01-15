import { HttpInterceptorFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/**
 * Interceptor that adds the X-Blog-Domain header to all API requests.
 * This allows the backend to resolve the correct blog based on the domain.
 */
export const domainInterceptor: HttpInterceptorFn = (req, next) => {
  const platformId = inject(PLATFORM_ID);
  
  // Only add header for API requests
  if (!req.url.includes('/api/')) {
    return next(req);
  }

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
