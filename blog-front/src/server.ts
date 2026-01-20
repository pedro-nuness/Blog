import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
const angularApp = new AngularNodeAppEngine();

/**
 * API endpoint for generating dynamic sitemap.xml
 * Fetches posts from the backend API and generates a sitemap
 */
app.get('/sitemap.xml', async (req, res) => {
  try {
    const host = req.get('X-Blog-Domain') || req.get('X-Forwarded-Host') || req.get('host') || 'localhost';
    // Use X-Forwarded-Proto from nginx, default to https for production
    const protocol = req.get('X-Forwarded-Proto') || 'https';
    const baseUrl = `${protocol}://${host}`;
    const apiUrl = process.env['API_URL'] || 'http://backend:8080';
    
    // Fetch posts from the API - use X-Blog-Domain header from nginx or fallback to host
    const blogDomain = req.get('X-Blog-Domain') || req.get('X-Forwarded-Host') || host;
    const response = await fetch(`${apiUrl}/api/v1/posts?size=1000`, {
      headers: {
        'X-Blog-Domain': blogDomain
      }
    });
    
    let posts: { slug: string; updatedAt: string }[] = [];
    if (response.ok) {
      const data = await response.json();
      posts = data.content || [];
    }
    
    // Generate sitemap XML
    const sitemap = generateSitemap(baseUrl, posts);
    
    res.set('Content-Type', 'application/xml');
    res.set('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
    res.send(sitemap);
  } catch (error) {
    console.error('Error generating sitemap:', error);
    // Return a basic sitemap on error
    const host = req.get('X-Blog-Domain') || req.get('X-Forwarded-Host') || req.get('host') || 'localhost';
    const protocol = req.get('X-Forwarded-Proto') || 'https';
    const baseUrl = `${protocol}://${host}`;
    res.set('Content-Type', 'application/xml');
    res.send(generateSitemap(baseUrl, []));
  }
});

function generateSitemap(baseUrl: string, posts: { slug: string; updatedAt: string }[]): string {
  const today = new Date().toISOString().split('T')[0];
  
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  
  <!-- Homepage -->
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  
  <!-- Static pages -->
  <url>
    <loc>${baseUrl}/sobre</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  
  <url>
    <loc>${baseUrl}/contato</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
  
  <url>
    <loc>${baseUrl}/buscar</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.5</priority>
  </url>
`;

  // Add posts
  for (const post of posts) {
    const lastmod = post.updatedAt 
      ? new Date(post.updatedAt).toISOString().split('T')[0] 
      : today;
    
    xml += `
  <url>
    <loc>${baseUrl}/post/${post.slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
  }

  xml += `
</urlset>`;

  return xml;
}

/**
 * Health check endpoint for Docker/Kubernetes
 * Returns 200 OK without triggering SSR
 */
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

/**
 * Serve static files from /browser
 * Note: In production, consider increasing maxAge for better caching
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1h',
    index: false,
    redirect: false,
  }),
);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);
