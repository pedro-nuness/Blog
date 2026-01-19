import { Component, inject, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { PublicApiService, AnalyticsService, BlogThemeService, SeoService } from '../../../core/services';
import { PostResponse, PostProductResponse } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { marked } from 'marked';

@Component({
  selector: 'app-post-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe, CurrencyPipe],
  template: `
    <div class="post-container">
      @if (loading()) {
        <div class="loading">
          <div class="spinner"></div>
          <p>Carregando post...</p>
        </div>
      } @else if (error()) {
        <div class="error">
          <h2>Post não encontrado</h2>
          <p>{{ error() }}</p>
          <a routerLink="/" class="back-link">← Voltar para o início</a>
        </div>
      } @else if (post()) {
        <article class="post">
          <header class="post-header">
            <a routerLink="/" class="back-link">← Voltar</a>
            
            <h1 class="post-title">{{ post()!.title }}</h1>
            
            <div class="post-meta">
              <span class="author">Por {{ post()!.authorName }}</span>
              <span class="separator">•</span>
              <time [dateTime]="post()!.publishedAt">
                {{ post()!.publishedAt | date:'dd MMMM yyyy, HH:mm' }}
              </time>
              @if (post()!.viewCount) {
                <span class="separator">•</span>
                <span class="views">{{ post()!.viewCount }} visualizações</span>
              }
            </div>
          </header>

          @if (post()!.featuredImageId) {
            <div class="featured-image">
              <img 
                [src]="getImageUrl(post()!.featuredImageId!)" 
                [alt]="post()!.title"
              />
            </div>
          }

          <!-- Produtos do Post - No início da página -->
          @if (products().length > 0) {
            <section class="products-section">
              <h2 class="products-title"><span class="material-symbols-outlined">shopping_cart</span> Produtos Mencionados</h2>
              
              <!-- Produtos em Destaque -->
              @if (featuredProducts().length > 0) {
                <div class="featured-products">
                  @for (product of featuredProducts(); track product.id) {
                    <div class="product-card featured">
                      <div class="featured-badge"><span class="material-symbols-outlined">star</span> Destaque</div>
                      @if (product.imageUrl || product.imageId) {
                        <div class="product-image">
                          <img [src]="getProductImageUrl(product)" [alt]="product.customTitle || product.name" />
                        </div>
                      }
                      <div class="product-info">
                        <h3 class="product-name" [title]="product.customTitle || product.name">{{ product.customTitle || product.name }}</h3>
                        @if (product.customDescription || product.description) {
                          <p class="product-description">{{ product.customDescription || product.description }}</p>
                        }
                        @if (product.brand) {
                          <span class="product-brand">{{ product.brand }}</span>
                        }
                        @if (product.rating) {
                          <div class="product-rating">
                            <span class="stars">{{ getStars(product.rating) }}</span>
                            <span class="rating-value">{{ product.rating }}</span>
                            @if (product.reviewCount) {
                              <span class="review-count">({{ product.reviewCount }} avaliações)</span>
                            }
                          </div>
                        }
                      </div>
                      @if (product.links && product.links.length > 0) {
                        <div class="product-links">
                          @for (link of product.links; track link.id) {
                            @if (link.active) {
                              <a 
                                [href]="link.affiliateUrl" 
                                target="_blank" 
                                rel="noopener sponsored"
                                class="buy-button"
                                [class.best-price]="link.isBestPrice"
                                (click)="trackClick(link.id)"
                              >
                                <span class="store-name">{{ link.store.name || 'Comprar' }}</span>
                                @if (link.price) {
                                  <span class="price">
                                    @if (link.originalPrice && link.originalPrice > link.price) {
                                      <span class="original-price">{{ link.originalPrice | currency:'BRL' }}</span>
                                    }
                                    {{ link.price | currency:'BRL' }}
                                  </span>
                                }
                                @if (link.isBestPrice) {
                                  <span class="best-badge">Melhor Preço</span>
                                }
                              </a>
                            }
                          }
                        </div>
                      }
                    </div>
                  }
                </div>
              }

              <!-- Outros Produtos -->
              @if (regularProducts().length > 0) {
                <div class="regular-products">
                  @for (product of regularProducts(); track product.id) {
                    <div class="product-card">
                      @if (product.imageUrl || product.imageId) {
                        <div class="product-image">
                          <img [src]="getProductImageUrl(product)" [alt]="product.customTitle || product.name" />
                        </div>
                      }
                      <div class="product-info">
                        <h3 class="product-name" [title]="product.customTitle || product.name">{{ product.customTitle || product.name }}</h3>
                        @if (product.brand) {
                          <span class="product-brand">{{ product.brand }}</span>
                        }
                        @if (product.rating) {
                          <div class="product-rating">
                            <span class="stars">{{ getStars(product.rating) }}</span>
                            <span class="rating-value">{{ product.rating }}</span>
                          </div>
                        }
                      </div>
                      @if (product.links && product.links.length > 0) {
                        <div class="product-links">
                          @for (link of product.links; track link.id) {
                            @if (link.active) {
                              <a 
                                [href]="link.affiliateUrl" 
                                target="_blank" 
                                rel="noopener sponsored"
                                class="buy-button compact"
                                [class.best-price]="link.isBestPrice"
                                (click)="trackClick(link.id)"
                              >
                                <span class="store-name">{{ link.store.name || 'Ver' }}</span>
                                @if (link.price) {
                                  <span class="price">{{ link.price | currency:'BRL' }}</span>
                                }
                              </a>
                            }
                          }
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </section>
          }

          <div class="post-content markdown-body" [innerHTML]="renderedContent()"></div>

          <footer class="post-footer">
            <a routerLink="/" class="back-link">← Voltar para o início</a>
          </footer>
        </article>
      }
    </div>
  `,
  styles: `
    .post-container {
      max-width: 800px;
      margin: 0 auto;
      padding: 2rem;
    }

    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 50vh;

      .spinner {
        width: 48px;
        height: 48px;
        border: 4px solid var(--border-color, #e0e0e0);
        border-top: 4px solid var(--primary-color, #667eea);
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    }

    .error {
      text-align: center;
      padding: 3rem;

      h2 {
        color: var(--text-color, #1a1a2e);
        margin-bottom: 0.5rem;
      }

      p {
        color: var(--text-muted, #888);
        margin-bottom: 1.5rem;
      }
    }

    .back-link {
      display: inline-block;
      color: var(--primary-color, #667eea);
      text-decoration: none;
      margin-bottom: 1rem;

      &:hover {
        text-decoration: underline;
      }
    }

    .post-header {
      margin-bottom: 2rem;
    }

    .post-title {
      font-size: 2.5rem;
      line-height: 1.2;
      color: var(--text-color, #1a1a2e);
      margin: 0 0 1rem;
    }

    .post-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      color: var(--text-muted, #888);
      font-size: 0.95rem;

      .separator {
        color: var(--border-color, #ccc);
      }
    }

    .featured-image {
      margin: 2rem 0;
      border-radius: 12px;
      overflow: hidden;

      img {
        width: 100%;
        height: auto;
        display: block;
      }
    }

    .post-content {
      font-size: 1.1rem;
      line-height: 1.8;
      color: var(--text-color, #1a1a2e);

      :deep(h2) {
        font-size: 1.75rem;
        margin: 2rem 0 1rem;
        color: var(--text-color, #1a1a2e);
      }

      :deep(h3) {
        font-size: 1.35rem;
        margin: 1.5rem 0 0.75rem;
        color: var(--text-color, #1a1a2e);
      }

      :deep(p) {
        margin: 0 0 1.5rem;
      }

      :deep(img) {
        max-width: 100%;
        height: auto;
        border-radius: 8px;
        margin: 1.5rem 0;
      }

      :deep(a) {
        color: var(--primary-color, #667eea);
      }

      :deep(blockquote) {
        border-left: 4px solid var(--primary-color, #667eea);
        margin: 1.5rem 0;
        padding: 1rem 1.5rem;
        background: var(--background-color, #f8f9fa);
        font-style: italic;
      }

      :deep(pre) {
        background: var(--code-bg, #1e1e1e);
        color: var(--code-text, #d4d4d4);
        padding: 1rem;
        border-radius: 8px;
        overflow-x: auto;
        margin: 1.5rem 0;
      }

      :deep(code) {
        font-family: 'Fira Code', monospace;
        font-size: 0.9em;
      }

      :deep(ul), :deep(ol) {
        margin: 1rem 0 1.5rem;
        padding-left: 1.5rem;

        li {
          margin-bottom: 0.5rem;
        }
      }
    }

    .post-footer {
      margin-top: 3rem;
      padding-top: 2rem;
      border-top: 1px solid var(--border-color, #e0e0e0);
    }

    /* Products Section */
    .products-section {
      margin: 3rem 0;
      padding: 2rem;
      background: var(--products-section-bg, linear-gradient(135deg, #f8f9ff 0%, #fff 100%));
      border-radius: 16px;
      border: 1px solid var(--border-color, #e8e8f0);
    }

    .products-title {
      font-size: 1.5rem;
      color: var(--text-color, #1a1a2e);
      margin: 0 0 1.5rem;
      padding-bottom: 1rem;
      border-bottom: 2px solid var(--border-color, #e0e0e0);
    }

    .featured-products {
      margin-bottom: 2rem;
    }

    .product-card {
      background: var(--surface-color, white);
      border-radius: 12px;
      padding: 1.25rem;
      margin-bottom: 1rem;
      box-shadow: var(--shadow-sm, 0 2px 8px rgba(0, 0, 0, 0.06));
      display: flex;
      gap: 1rem;
      align-items: center;
      transition: transform 0.2s, box-shadow 0.2s;
      position: relative;

      &:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow-md, 0 4px 16px rgba(0, 0, 0, 0.1));
      }

      &.featured {
        border: 2px solid var(--featured-border, #ffc107);
        background: var(--featured-bg, linear-gradient(135deg, #fffbeb 0%, #fff 100%));
        padding: 1.5rem;
      }

      .featured-badge {
        position: absolute;
        top: -10px;
        left: 20px;
        background: var(--featured-badge-bg, #ffc107);
        color: var(--featured-badge-text, #333);
        font-size: 0.75rem;
        font-weight: 600;
        padding: 0.25rem 0.75rem;
        border-radius: 12px;
        display: flex;
        align-items: center;
        gap: 0.25rem;
        
        .material-symbols-outlined {
          font-size: 0.9rem;
        }
      }
    }

    .product-image {
      width: 100px;
      min-width: 100px;
      aspect-ratio: 1;
      border-radius: 8px;
      overflow: hidden;
      background: var(--background-color, #f0f0f0);
      flex-shrink: 0;

      .featured & {
        width: 120px;
        min-width: 120px;
      }

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }

    .product-info {
      min-width: 0;
      flex: 1;
      overflow: hidden;

      .product-name {
        font-size: 1rem;
        font-weight: 600;
        color: var(--text-color, #1a1a2e);
        margin: 0 0 0.5rem;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        text-overflow: ellipsis;
        line-height: 1.3;
        max-height: 2.6em;
        word-break: break-word;
      }

      .product-description {
        font-size: 0.85rem;
        color: var(--text-muted, #888);
        margin: 0 0 0.5rem;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .product-brand {
        display: inline-block;
        font-size: 0.75rem;
        color: var(--text-muted, #888);
        background: var(--background-color, #f0f0f0);
        padding: 0.2rem 0.5rem;
        border-radius: 4px;
        margin-right: 0.5rem;
      }

      .product-rating {
        display: flex;
        align-items: center;
        gap: 0.25rem;
        margin-top: 0.5rem;

        .stars {
          color: var(--rating-star-color, #ffc107);
          font-size: 0.9rem;
        }

        .rating-value {
          font-weight: 600;
          color: var(--text-color, #1a1a2e);
          font-size: 0.85rem;
        }

        .review-count {
          color: var(--text-muted, #888);
          font-size: 0.8rem;
        }
      }
    }

    .product-links {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      flex-shrink: 0;
    }

    .buy-button {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.25rem;
      padding: 0.75rem 1.25rem;
      background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
      color: var(--primary-contrast, white);
      text-decoration: none;
      border-radius: 8px;
      font-weight: 500;
      transition: opacity 0.2s, transform 0.2s;
      min-width: 130px;
      max-width: 160px;
      text-align: center;
      white-space: nowrap;

      &:hover {
        opacity: 0.9;
        transform: scale(1.02);
      }

      &.best-price {
        background: var(--gradient-success, linear-gradient(135deg, #28a745 0%, #20c997 100%));
      }

      .store-name {
        font-size: 0.85rem;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
      }

      &.compact {
        padding: 0.5rem 1rem;
        min-width: 120px;
      }

      .store-name {
        font-size: 0.9rem;
      }

      .price {
        font-size: 1rem;
        font-weight: 700;

        .original-price {
          font-size: 0.75rem;
          text-decoration: line-through;
          opacity: 0.7;
          margin-right: 0.25rem;
        }
      }

      .best-badge {
        font-size: 0.65rem;
        background: rgba(255, 255, 255, 0.2);
        padding: 0.15rem 0.5rem;
        border-radius: 4px;
      }
    }

    .regular-products {
      display: grid;
      gap: 1rem;
    }

    @media (max-width: 768px) {
      .product-card {
        flex-wrap: wrap;
        gap: 0.75rem;
      }

      .product-image {
        width: 80px;
        min-width: 80px;

        .featured & {
          width: 100px;
          min-width: 100px;
        }
      }

      .product-info {
        flex: 1;
        min-width: calc(100% - 100px);

        .product-name {
          font-size: 0.95rem;
        }
      }

      .product-links {
        width: 100%;
        flex-direction: row;
        flex-wrap: wrap;
        justify-content: stretch;
      }

      .buy-button {
        flex: 1;
        min-width: 100px;
        max-width: none;
      }
    }
  `,
})
export class PostDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly publicApi = inject(PublicApiService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly analytics = inject(AnalyticsService);
  private readonly blogTheme = inject(BlogThemeService);
  private readonly seo = inject(SeoService);

  // Blog config from centralized service
  readonly blogSlug = this.blogTheme.blogSlug;
  readonly post = signal<PostResponse | null>(null);
  readonly products = signal<PostProductResponse[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly renderedContent = computed<SafeHtml>(() => {
    const content = this.post()?.content;
    if (!content) return '';
    const html = marked.parse(content, { async: false }) as string;
    return this.sanitizer.bypassSecurityTrustHtml(html);
  });

  readonly featuredProducts = computed(() => 
    this.products().filter(p => p.featured).sort((a, b) => a.position - b.position)
  );

  readonly regularProducts = computed(() => 
    this.products().filter(p => !p.featured).sort((a, b) => a.position - b.position)
  );

  ngOnInit(): void {
    // Theme is already applied via APP_INITIALIZER
    this.route.params.subscribe((params) => {
      const postSlug = params['slug'];
      if (postSlug) {
        this.loadPost(postSlug);
      }
    });
  }

  loadPost(slug: string): void {
    this.loading.set(true);
    this.error.set(null);

    // Use domain-based API
    this.publicApi.getPostByDomain(slug).subscribe({
      next: (post) => {
        this.post.set(post);
        this.loading.set(false);
        
        // Apply SEO meta tags
        this.applySeo(post);
        
        // Track pageview
        this.analytics.trackPageview(this.blogSlug(), slug);
        // Carregar produtos do post
        this.loadPostProducts(slug);
      },
      error: (err) => {
        this.error.set('O post que você procura não foi encontrado.');
        this.loading.set(false);
        
        // Set noindex for error pages
        this.seo.updateMetaTags({
          title: 'Post não encontrado',
          noIndex: true
        });
        
        console.error(err);
      },
    });
  }

  private applySeo(post: PostResponse): void {
    const imageUrl = post.featuredImageId 
      ? this.getImageUrl(post.featuredImageId)
      : undefined;
    
    const categories = post.categories?.map(c => c.name) || [];
    
    // Extract SEO metadata from post (configured in admin panel)
    const seoMeta = post.seoMetadata || {};
    const metaTitle = seoMeta['metaTitle'] as string || seoMeta['title'] as string;
    const metaDescription = seoMeta['metaDescription'] as string || seoMeta['description'] as string;
    const metaKeywords = seoMeta['keywords'] as string[] || [];
    const ogImage = seoMeta['ogImage'] as string;
    
    // Combine post keywords with categories for better SEO
    const allKeywords = [...metaKeywords, ...categories];
    
    // Update meta tags
    this.seo.updateMetaTags({
      title: metaTitle || post.title,
      description: metaDescription || post.excerpt || post.content?.substring(0, 160),
      keywords: allKeywords.length > 0 ? allKeywords : undefined,
      image: ogImage || imageUrl,
      type: 'article',
      author: post.authorName,
      publishedTime: post.publishedAt || undefined,
      modifiedTime: post.updatedAt,
      section: categories[0],
      tags: categories,
      canonicalUrl: `/post/${post.slug}`
    });
    
    // Add Article schema (JSON-LD)
    this.seo.clearSchemas();
    this.seo.setArticleSchema({
      title: metaTitle || post.title,
      description: metaDescription || post.excerpt,
      image: ogImage || imageUrl,
      author: post.authorName,
      publishedAt: post.publishedAt || undefined,
      updatedAt: post.updatedAt,
      url: `/post/${post.slug}`
    });
    
    // Add Breadcrumb schema
    this.seo.setBreadcrumbSchema([
      { name: 'Início', url: '/' },
      ...(categories[0] ? [{ name: categories[0] }] : []),
      { name: post.title }
    ]);
  }

  loadPostProducts(postSlug: string): void {
    this.publicApi.getPostProducts(this.blogSlug(), postSlug).subscribe({
      next: (products) => {
        this.products.set(products);
        // Add product schemas for SEO
        this.applyProductsSchema(products);
      },
      error: (err) => {
        console.error('Erro ao carregar produtos:', err);
        this.products.set([]);
      },
    });
  }

  private applyProductsSchema(products: PostProductResponse[]): void {
    // Add schema for featured products (most important for SEO)
    const featuredProducts = products.filter(p => p.featured);
    
    for (const product of featuredProducts.slice(0, 3)) {
      const bestLink = product.links?.find(l => l.isBestPrice && l.active) 
        || product.links?.find(l => l.active);
      
      this.seo.setProductSchema({
        name: product.customTitle || product.name,
        description: (product.customDescription || product.description) ?? undefined,
        image: this.getProductImageUrl(product) || undefined,
        brand: product.brand ?? undefined,
        price: bestLink?.price ?? undefined,
        currency: 'BRL',
        url: bestLink?.affiliateUrl,
        rating: product.rating ?? undefined,
        reviewCount: product.reviewCount ?? undefined
      });
    }
  }

  getImageUrl(fileId: string): string {
    return `${environment.apiUrl}/api/v1/files/${fileId}/download`;
  }

  getProductImageUrl(product: PostProductResponse): string {
    if (product.imageId) {
      return `${environment.apiUrl}/api/v1/files/${product.imageId}/download`;
    }
    return product.imageUrl || '';
  }

  getStars(rating: number): string {
    const fullStars = Math.floor(rating);
    const hasHalf = rating % 1 >= 0.5;
    let stars = '★'.repeat(fullStars);
    if (hasHalf) stars += '½';
    return stars;
  }

  trackClick(linkId: string): void {
    this.analytics.trackLinkClick(this.blogSlug(), this.post()?.slug || '', linkId);
  }

  ngOnDestroy(): void {
    this.analytics.reset();
    this.seo.clearSchemas();
  }
}
