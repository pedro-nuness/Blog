export const environment = {
  production: false,
  apiUrl: 'http://localhost',
  // SSR API URL - used by server-side rendering (must be accessible from the SSR container)
  // Points directly to backend since nginx depends on frontend (not available at startup)
  ssrApiUrl: 'http://backend:8080',
  defaultBlogSlug: 'guia-smart',
  /**
   * When true, uses domain-based blog resolution (production mode).
   * When false, uses the defaultBlogSlug for all requests (local development).
   */
  useDomainResolution: false,
};
