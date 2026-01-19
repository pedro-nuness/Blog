export const environment = {
  production: true,
  // Empty string for relative URLs - will use the current domain automatically
  apiUrl: '',
  // SSR API URL - used by server-side rendering to reach the backend
  // Points directly to backend since nginx depends on frontend (not available at startup)
  ssrApiUrl: 'http://backend:8080',
  defaultBlogSlug: 'guia-smart',
  /**
   * When true, uses domain-based blog resolution (production mode).
   * When false, uses the defaultBlogSlug for all requests (local development).
   */
  useDomainResolution: true,
};
