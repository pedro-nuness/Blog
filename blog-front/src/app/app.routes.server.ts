import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Admin routes - client-side only (no SSR)
  {
    path: 'admin/**',
    renderMode: RenderMode.Client
  },
  // All other routes - server-side render on each request for fresh content
  {
    path: '**',
    renderMode: RenderMode.Server
  }
];
