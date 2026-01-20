import { Injectable, PLATFORM_ID, REQUEST, inject } from '@angular/core';
import { isPlatformBrowser, isPlatformServer } from '@angular/common';
import { environment } from '../../../environments/environment';

/**
 * Service to resolve the current blog based on the domain.
 * Works in both browser (window.location) and SSR (from request headers).
 * 
 * In local development mode (useDomainResolution = false), always uses defaultBlogSlug.
 * In production mode (useDomainResolution = true), resolves blog from domain/subdomain.
 */
@Injectable({
  providedIn: 'root',
})
export class DomainService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly request = inject(REQUEST, { optional: true });
  private cachedDomain: string | null = null;
  private cachedSlug: string | null = null;

  /**
   * Check if domain resolution is enabled (production mode).
   */
  isDomainResolutionEnabled(): boolean {
    return environment.useDomainResolution === true;
  }

  /**
   * Get the current domain from the browser or SSR context.
   */
  getDomain(): string {
    if (this.cachedDomain) {
      return this.cachedDomain;
    }

    if (isPlatformBrowser(this.platformId)) {
      this.cachedDomain = window.location.hostname;
    } else if (isPlatformServer(this.platformId) && this.request) {
      // In SSR, get domain from request headers set by nginx
      const blogDomain = this.request.headers.get('x-blog-domain');
      const forwardedHost = this.request.headers.get('x-forwarded-host');
      const hostHeader = this.request.headers.get('host');
      
      let domain = blogDomain || forwardedHost || hostHeader || 'localhost';
      
      // Remove port if present
      if (domain.includes(':')) {
        domain = domain.split(':')[0];
      }
      
      this.cachedDomain = domain;
    } else {
      this.cachedDomain = 'localhost';
    }

    return this.cachedDomain;
  }

  /**
   * Set domain from SSR request (called from server.ts)
   */
  setDomainFromRequest(domain: string): void {
    this.cachedDomain = this.cleanDomain(domain);
  }

  /**
   * Get the blog slug based on current domain.
   * 
   * If useDomainResolution is false (local development), always returns defaultBlogSlug.
   * If useDomainResolution is true (production), resolves from domain/subdomain.
   */
  getBlogSlug(): string {
    // In local mode, always use the default blog slug
    if (!this.isDomainResolutionEnabled()) {
      return environment.defaultBlogSlug;
    }

    const domain = this.getDomain();
    
    // Extract slug from subdomain or use domain mapping
    this.cachedSlug = this.extractSlugFromDomain(domain);

    if(!this.cachedSlug){ 
        return environment.defaultBlogSlug;
    }
    
    return this.cachedSlug;
  }

  /**
   * Set blog slug directly (useful for SSR or testing)
   */
  setBlogSlug(slug: string): void {
    this.cachedSlug = slug;
  }

  /**
   * Check if we're on a custom domain (not localhost or main domain)
   */
  isCustomDomain(): boolean {
    // In local mode, never consider it a custom domain
    if (!this.isDomainResolutionEnabled()) {
      return false;
    }
    
    const domain = this.getDomain();
    return !domain.includes('localhost') && 
           !domain.includes('127.0.0.1')
  }

  /**
   * Extract blog slug from domain.
   * Supports:
   * - Subdomain: beleza-pro.guia-smart.com -> beleza-pro
   * - Custom domain: meusite.com -> resolved by backend
   */
  private extractSlugFromDomain(domain: string): string | null {
    const cleaned = this.cleanDomain(domain);
    
    // Check if it's a subdomain of the main domain
    const mainDomain = 'guia-smart.com';
    if (cleaned.endsWith(mainDomain) && cleaned !== mainDomain) {
      const subdomain = cleaned.replace(`.${mainDomain}`, '');
      if (subdomain && !subdomain.includes('.')) {
        return subdomain;
      }
    }

    // For custom domains, the backend will resolve via X-Blog-Domain header
    // Return null to indicate backend should resolve
    return null;
  }

  private cleanDomain(domain: string): string {
    let cleaned = domain.toLowerCase().trim();
    
    // Remove protocol
    if (cleaned.startsWith('https://')) {
      cleaned = cleaned.substring(8);
    } else if (cleaned.startsWith('http://')) {
      cleaned = cleaned.substring(7);
    }
    
    // Remove www
    if (cleaned.startsWith('www.')) {
      cleaned = cleaned.substring(4);
    }
    
    // Remove port
    const portIndex = cleaned.indexOf(':');
    if (portIndex > 0) {
      cleaned = cleaned.substring(0, portIndex);
    }
    
    // Remove trailing slash
    if (cleaned.endsWith('/')) {
      cleaned = cleaned.substring(0, cleaned.length - 1);
    }
    
    return cleaned;
  }
}
