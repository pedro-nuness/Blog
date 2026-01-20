import { Injectable, inject, PLATFORM_ID, Optional, Inject } from '@angular/core';
import { isPlatformBrowser, isPlatformServer, DOCUMENT } from '@angular/common';
import { REQUEST } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { BlogThemeService } from './blog-theme.service';

export interface SeoConfig {
  title?: string;
  description?: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'product';
  author?: string;
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  tags?: string[];
  noIndex?: boolean;
  canonicalUrl?: string;
}

export interface ArticleSchema {
  '@context': string;
  '@type': string;
  headline: string;
  description?: string;
  image?: string[];
  author?: {
    '@type': string;
    name: string;
  };
  publisher?: {
    '@type': string;
    name: string;
    logo?: {
      '@type': string;
      url: string;
    };
  };
  datePublished?: string;
  dateModified?: string;
  mainEntityOfPage?: {
    '@type': string;
    '@id': string;
  };
}

export interface WebsiteSchema {
  '@context': string;
  '@type': string;
  name: string;
  url: string;
  description?: string;
  potentialAction?: {
    '@type': string;
    target: string;
    'query-input': string;
  };
}

export interface BreadcrumbSchema {
  '@context': string;
  '@type': string;
  itemListElement: Array<{
    '@type': string;
    position: number;
    name: string;
    item?: string;
  }>;
}

export interface ProductSchema {
  '@context': string;
  '@type': string;
  name: string;
  description?: string;
  image?: string;
  brand?: {
    '@type': string;
    name: string;
  };
  offers?: {
    '@type': string;
    price?: number;
    priceCurrency?: string;
    availability?: string;
    url?: string;
  };
  aggregateRating?: {
    '@type': string;
    ratingValue: number;
    reviewCount?: number;
  };
}

export interface OrganizationSchema {
  '@context': string;
  '@type': string;
  name: string;
  url: string;
  logo?: string;
  description?: string;
  sameAs?: string[];
  contactPoint?: {
    '@type': string;
    telephone?: string;
    email?: string;
    contactType: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class SeoService {
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly document = inject(DOCUMENT);
  private readonly blogTheme = inject(BlogThemeService);

  private schemaScripts: HTMLScriptElement[] = [];
  private defaultTitle = 'Blog';
  private defaultDescription = '';
  private defaultKeywords: string[] = [];
  private baseUrl = '';

  constructor(
    @Optional() @Inject(REQUEST) private request: Request | null
  ) {}

  /**
   * Initialize SEO service with blog configuration
   */
  initialize(): void {
    const blogName = this.blogTheme.blogName();
    const variables = this.blogTheme.variables();
    
    this.defaultTitle = blogName || 'Blog';
    this.defaultDescription = variables['seo_description'] || variables['hero_subtitle'] || '';
    
    // Determine base URL:
    // 1. From blog variables (base_url)
    // 2. From SSR request headers (x-blog-domain, x-forwarded-host, host)
    // 3. From browser window.location.origin
    this.baseUrl = this.resolveBaseUrl(variables);
    
    // Parse keywords from blog variables (comma-separated)
    const keywordsString = variables['seo_keywords'] || '';
    this.defaultKeywords = keywordsString
      .split(',')
      .map((k: string) => k.trim())
      .filter((k: string) => k.length > 0);
  }

  /**
   * Update all SEO meta tags for a page
   */
  updateMetaTags(config: SeoConfig): void {
    this.initialize();
    
    const fullTitle = config.title 
      ? `${config.title} | ${this.defaultTitle}` 
      : this.defaultTitle;
    
    const description = config.description || this.defaultDescription;
    const url = config.url || this.getCurrentUrl();
    const image = config.image || '';
    const type = config.type || 'website';

    // Basic meta tags
    this.title.setTitle(fullTitle);
    this.updateTag('description', description);
    
    // Merge config keywords with default blog keywords
    const allKeywords = [
      ...(config.keywords || []),
      ...this.defaultKeywords
    ];
    // Remove duplicates and empty strings
    const uniqueKeywords = [...new Set(allKeywords)].filter(k => k.length > 0);
    if (uniqueKeywords.length > 0) {
      this.updateTag('keywords', uniqueKeywords.join(', '));
    }

    // Robots
    if (config.noIndex) {
      this.updateTag('robots', 'noindex, nofollow');
    } else {
      this.updateTag('robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    }

    // Canonical URL
    this.setCanonicalUrl(config.canonicalUrl || url);

    // Open Graph
    this.updateProperty('og:title', fullTitle);
    this.updateProperty('og:description', description);
    this.updateProperty('og:url', url);
    this.updateProperty('og:type', type);
    this.updateProperty('og:site_name', this.defaultTitle);
    this.updateProperty('og:locale', 'pt_BR');
    
    if (image) {
      this.updateProperty('og:image', this.getAbsoluteUrl(image));
      this.updateProperty('og:image:alt', config.title || this.defaultTitle);
      this.updateProperty('og:image:width', '1200');
      this.updateProperty('og:image:height', '630');
    }

    // Twitter Card
    this.updateTag('twitter:card', image ? 'summary_large_image' : 'summary');
    this.updateTag('twitter:title', fullTitle);
    this.updateTag('twitter:description', description);
    if (image) {
      this.updateTag('twitter:image', this.getAbsoluteUrl(image));
      this.updateTag('twitter:image:alt', config.title || this.defaultTitle);
    }

    // Article specific
    if (type === 'article') {
      if (config.author) {
        this.updateProperty('article:author', config.author);
      }
      if (config.publishedTime) {
        this.updateProperty('article:published_time', config.publishedTime);
      }
      if (config.modifiedTime) {
        this.updateProperty('article:modified_time', config.modifiedTime);
      }
      if (config.section) {
        this.updateProperty('article:section', config.section);
      }
      if (config.tags && config.tags.length > 0) {
        config.tags.forEach(tag => {
          this.meta.addTag({ property: 'article:tag', content: tag });
        });
      }
    }
  }

  /**
   * Get default keywords configured for the blog.
   * These are automatically included in all pages via updateMetaTags.
   */
  getDefaultKeywords(): string[] {
    this.initialize();
    return [...this.defaultKeywords];
  }

  /**
   * Set canonical URL
   */
  setCanonicalUrl(url: string): void {
    if (!isPlatformBrowser(this.platformId) && !this.document) return;

    const absoluteUrl = this.getAbsoluteUrl(url);
    let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    
    if (!link) {
      const newLink = this.document.createElement('link');
      newLink.setAttribute('rel', 'canonical');
      newLink.setAttribute('href', absoluteUrl);
      this.document.head.appendChild(newLink);
    } else {
      link.setAttribute('href', absoluteUrl);
    }
  }

  /**
   * Add Article structured data (JSON-LD)
   */
  setArticleSchema(article: {
    title: string;
    description?: string;
    image?: string;
    author: string;
    publishedAt?: string;
    updatedAt?: string;
    url: string;
  }): void {
    this.initialize();

    const schema: ArticleSchema = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description: article.description,
      author: {
        '@type': 'Person',
        name: article.author,
      },
      publisher: {
        '@type': 'Organization',
        name: this.defaultTitle,
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': this.getAbsoluteUrl(article.url),
      },
    };

    if (article.image) {
      schema.image = [this.getAbsoluteUrl(article.image)];
    }

    if (article.publishedAt) {
      schema.datePublished = article.publishedAt;
    }

    if (article.updatedAt) {
      schema.dateModified = article.updatedAt;
    }

    this.addJsonLd(schema);
  }

  /**
   * Add Website structured data with search action
   */
  setWebsiteSchema(): void {
    this.initialize();

    const schema: WebsiteSchema = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: this.defaultTitle,
      url: this.baseUrl,
      description: this.defaultDescription,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${this.baseUrl}/buscar?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    };

    this.addJsonLd(schema);
    
    // Also add Organization schema for logo in search results
    this.setOrganizationSchema();
  }

  /**
   * Add Organization structured data for logo in Google search results.
   * This is what Google uses to display your logo in search results.
   * Configure the logo via the 'seo_logo' variable (recommended: 112x112px square).
   */
  setOrganizationSchema(): void {
    this.initialize();
    const variables = this.blogTheme.variables();
    
    // Get logo URL from variables (priority: seo_logo > seo_og_image > --logo-url)
    const logoUrl = variables['seo_logo'] || variables['seo_og_image'] || variables['--logo-url'] || '';
    
    const schema: OrganizationSchema = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: this.defaultTitle,
      url: this.baseUrl,
      description: this.defaultDescription,
    };

    // Add logo if configured
    if (logoUrl) {
      schema.logo = this.getAbsoluteUrl(logoUrl);
    }

    // Add social media links
    const socialLinks: string[] = [];
    const socialVars = ['--social-facebook', '--social-instagram', '--social-twitter', '--social-youtube', '--social-tiktok', '--social-pinterest'];
    socialVars.forEach(key => {
      const url = variables[key];
      if (url && url.trim()) {
        socialLinks.push(url.trim());
      }
    });
    if (socialLinks.length > 0) {
      schema.sameAs = socialLinks;
    }

    // Add contact info if available
    const contactEmail = variables['--contact-email'];
    const contactPhone = variables['--contact-phone'];
    if (contactEmail || contactPhone) {
      schema.contactPoint = {
        '@type': 'ContactPoint',
        contactType: 'customer service',
        ...(contactEmail && { email: contactEmail }),
        ...(contactPhone && { telephone: contactPhone }),
      };
    }

    this.addJsonLd(schema);
  }

  /**
   * Add Breadcrumb structured data
   */
  setBreadcrumbSchema(items: Array<{ name: string; url?: string }>): void {
    this.initialize();

    const schema: BreadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        ...(item.url && { item: this.getAbsoluteUrl(item.url) }),
      })),
    };

    this.addJsonLd(schema);
  }

  /**
   * Add Product structured data
   */
  setProductSchema(product: {
    name: string;
    description?: string;
    image?: string;
    brand?: string;
    price?: number;
    currency?: string;
    url?: string;
    rating?: number;
    reviewCount?: number;
  }): void {
    const schema: ProductSchema = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
    };

    if (product.image) {
      schema.image = this.getAbsoluteUrl(product.image);
    }

    if (product.brand) {
      schema.brand = {
        '@type': 'Brand',
        name: product.brand,
      };
    }

    if (product.price) {
      schema.offers = {
        '@type': 'Offer',
        price: product.price,
        priceCurrency: product.currency || 'BRL',
        availability: 'https://schema.org/InStock',
        url: product.url,
      };
    }

    if (product.rating) {
      schema.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        reviewCount: product.reviewCount,
      };
    }

    this.addJsonLd(schema);
  }

  /**
   * Clear all schema scripts (call before adding new ones)
   */
  clearSchemas(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.schemaScripts.forEach(script => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    });
    this.schemaScripts = [];
  }

  /**
   * Reset to default meta tags
   */
  resetToDefaults(): void {
    this.initialize();
    this.updateMetaTags({
      title: undefined,
      description: this.defaultDescription,
    });
    this.clearSchemas();
  }

  // Private methods

  /**
   * Resolve the base URL for absolute URLs in SEO tags.
   * Priority:
   * 1. Blog variables (base_url)
   * 2. SSR request headers (x-blog-domain, x-forwarded-host, host)
   * 3. Browser window.location.origin
   */
  private resolveBaseUrl(variables: Record<string, string>): string {
    // 1. Check blog variables first
    if (variables['base_url']) {
      return variables['base_url'];
    }

    // 2. On SSR, extract from request headers (set by nginx)
    if (isPlatformServer(this.platformId) && this.request) {
      const headers = this.request.headers;
      const domain = headers.get('x-blog-domain') 
        || headers.get('x-forwarded-host') 
        || headers.get('host');
      
      if (domain) {
        // Use https:// by default for production
        const protocol = headers.get('x-forwarded-proto') || 'https';
        return `${protocol}://${domain}`;
      }
    }

    // 3. On browser, use window.location.origin
    if (isPlatformBrowser(this.platformId)) {
      return window.location.origin;
    }

    // Fallback: empty string (relative URLs)
    return '';
  }

  private updateTag(name: string, content: string): void {
    this.meta.updateTag({ name, content });
  }

  private updateProperty(property: string, content: string): void {
    this.meta.updateTag({ property, content });
  }

  private getCurrentUrl(): string {
    return `${this.baseUrl}${this.router.url}`;
  }

  private getAbsoluteUrl(url: string): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${this.baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  private addJsonLd(schema: object): void {
    if (!isPlatformBrowser(this.platformId)) {
      // For SSR, inject into document head
      const script = this.document.createElement('script');
      script.type = 'application/ld+json';
      script.text = JSON.stringify(schema);
      this.document.head.appendChild(script);
      return;
    }

    const script = this.document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(schema);
    this.document.head.appendChild(script);
    this.schemaScripts.push(script);
  }
}
