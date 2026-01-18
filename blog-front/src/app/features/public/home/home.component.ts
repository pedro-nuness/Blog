import { Component, inject, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PublicApiService, AnalyticsService, BlogThemeService, SeoService } from '../../../core/services';
import { PageResponse, PostSummaryResponse, CategoryResponse } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { PostCardComponent } from '../post-card/post-card.component';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of, catchError } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

interface CategorySection {
  category: CategoryResponse;
  posts: PostSummaryResponse[];
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, PostCardComponent, RouterLink, FormsModule],
  template: `
    <div class="home-page">
      @if (loading()) {
        <div class="loading-screen">
          <div class="spinner"></div>
          <p>Carregando...</p>
        </div>
      } @else if (error()) {
        <div class="error-screen">
          <span class="material-symbols-outlined">error</span>
          <p>{{ error() }}</p>
          <button (click)="loadPosts()">Tentar novamente</button>
        </div>
      } @else {
        <!-- Hero Section with Search -->
        <section class="hero-section" [class.has-image]="heroBgImage()">
          @if (heroBgImage()) {
            <div class="hero-bg" [style.backgroundImage]="'url(' + heroBgImage() + ')'"></div>
            <div class="hero-overlay"></div>
          }
          <div class="hero-content">
            <h1>{{ heroTitle() }}</h1>
            <p class="hero-subtitle">{{ heroSubtitle() }}</p>
            
            <!-- Search Box -->
            <div class="search-container">
              <div class="search-box" [class.has-results]="searchResults().length > 0 && showSearchResults()">
                <span class="material-symbols-outlined search-icon">search</span>
                <input 
                  type="text" 
                  [(ngModel)]="searchQuery"
                  (ngModelChange)="onSearchInput($event)"
                  (focus)="showSearchResults.set(true)"
                  (blur)="onSearchBlur()"
                  placeholder="Buscar posts..."
                  class="search-input"
                />
                @if (searchQuery()) {
                  <button class="clear-btn" (click)="clearSearch()">
                    <span class="material-symbols-outlined">close</span>
                  </button>
                }
                @if (isSearching()) {
                  <div class="search-spinner"></div>
                }
              </div>
              
              <!-- Search Suggestions -->
              @if (showSearchResults() && searchResults().length > 0) {
                <div class="search-results">
                  @for (post of searchResults(); track post.id) {
                    <a [routerLink]="['/post', post.slug]" class="search-result-item">
                      <div class="result-image">
                        @if (post.featuredImageId) {
                          <img [src]="getImageUrl(post.featuredImageId)" [alt]="post.title" />
                        } @else {
                          <span class="material-symbols-outlined">article</span>
                        }
                      </div>
                      <div class="result-content">
                        <span class="result-title">{{ post.title }}</span>
                        @if (post.categories?.[0]) {
                          <span class="result-category">{{ post.categories![0] }}</span>
                        }
                      </div>
                    </a>
                  }
                  @if (searchResults().length >= 5) {
                    <a [routerLink]="['/buscar']" [queryParams]="{q: searchQuery()}" class="see-all-results">
                      Ver todos os resultados
                      <span class="material-symbols-outlined">arrow_forward</span>
                    </a>
                  }
                </div>
              }
            </div>
          </div>
        </section>

        <!-- Quick Categories -->
        @if (apiCategories().length > 0) {
          <section class="quick-categories">
            <div class="container">
              <div class="categories-scroll">
                @for (category of apiCategories(); track category.id) {
                  <a 
                    [routerLink]="['/buscar']"
                    [queryParams]="{categoryId: category.id}"
                    class="category-pill"
                    [style.--pill-color]="category.color || 'var(--primary-color)'">
                    @if (category.imageId) {
                      <img [src]="getImageUrl(category.imageId)" [alt]="category.name" class="pill-image" />
                    } @else {
                      <span class="material-symbols-outlined pill-icon">{{ category.icon || 'folder' }}</span>
                    }
                    <span class="pill-name">{{ category.name }}</span>
                  </a>
                }
              </div>
            </div>
          </section>
        }

        <!-- Category Sections with Carousels -->
        @for (section of categorySections(); track section.category.id) {
          <section class="category-section" [style.--section-color]="section.category.color || 'var(--primary-color)'">
            <div class="container">
              <div class="section-header">
                <div class="header-left">
                  @if (section.category.imageId) {
                    <img [src]="getImageUrl(section.category.imageId)" [alt]="section.category.name" class="section-image" />
                  } @else {
                    <span class="section-icon material-symbols-outlined" [style.color]="section.category.color || 'var(--primary-color)'">
                      {{ section.category.icon || 'folder' }}
                    </span>
                  }
                  <div class="header-text">
                    <h2>{{ section.category.name }}</h2>
                    @if (section.category.description) {
                      <p class="section-description">{{ section.category.description }}</p>
                    }
                  </div>
                </div>
                <a [routerLink]="['/buscar']" [queryParams]="{categoryId: section.category.id}" class="see-all">
                  Ver todos
                  <span class="material-symbols-outlined">chevron_right</span>
                </a>
              </div>
              
              <div class="posts-carousel" #carousel>
                <button class="carousel-nav prev" (click)="scrollCarousel(carousel, -1)" [class.hidden]="isAtStart(carousel)">
                  <span class="material-symbols-outlined">chevron_left</span>
                </button>
                <div class="carousel-track">
                  @for (post of section.posts.slice(0, 8); track post.id) {
                    <app-post-card [post]="post" [blogSlug]="blogSlug()" class="carousel-item" />
                  }
                </div>
                <button class="carousel-nav next" (click)="scrollCarousel(carousel, 1)" [class.hidden]="isAtEnd(carousel)">
                  <span class="material-symbols-outlined">chevron_right</span>
                </button>
              </div>
            </div>
          </section>
        }

        <!-- Latest Posts (if no categories) -->
        @if (categorySections().length === 0 && posts().length > 0) {
          <section class="latest-section">
            <div class="container">
              <div class="section-header">
                <div class="header-left">
                  <span class="section-icon material-symbols-outlined">schedule</span>
                  <div class="header-text">
                    <h2>Últimas Publicações</h2>
                  </div>
                </div>
              </div>
              
              <div class="posts-grid">
                @for (post of posts(); track post.id) {
                  <app-post-card [post]="post" [blogSlug]="blogSlug()" />
                }
              </div>

              <!-- Pagination -->
              @if (pagination() && pagination()!.totalPages > 1) {
                <nav class="pagination" aria-label="Navegação de páginas">
                  <button 
                    class="pagination-btn"
                    [disabled]="pagination()!.first" 
                    (click)="loadPosts(currentPage() - 1)">
                    <span class="material-symbols-outlined">chevron_left</span>
                  </button>

                  <div class="pagination-info">
                    Página {{ currentPage() + 1 }} de {{ pagination()!.totalPages }}
                  </div>

                  <button 
                    class="pagination-btn"
                    [disabled]="pagination()!.last" 
                    (click)="loadPosts(currentPage() + 1)">
                    <span class="material-symbols-outlined">chevron_right</span>
                  </button>
                </nav>
              }
            </div>
          </section>
        }

        <!-- CTA Section -->
        @if (heroCtaText()) {
          <section class="cta-section">
            <div class="container">
              <div class="cta-content">
                <h2>{{ ctaTitle() || 'Explore mais conteúdos' }}</h2>
                <p>{{ ctaDescription() || 'Descubra posts sobre diversos temas' }}</p>
                <a [href]="heroCtaUrl()" class="cta-btn">
                  {{ heroCtaText() }}
                  <span class="material-symbols-outlined">arrow_forward</span>
                </a>
              </div>
            </div>
          </section>
        }
      }
    </div>
  `,
  styles: `
    .home-page {
      min-height: 100vh;
      background: var(--background-color, #f8f9fa);
    }

    .container {
      max-width: var(--container-max-width, 1280px);
      margin: 0 auto;
      padding: 0 var(--spacing-lg, 1.5rem);
    }

    /* Hero Section */
    .hero-section {
      position: relative;
      min-height: 400px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--gradient-primary, linear-gradient(135deg, var(--primary-color, #667eea) 0%, var(--secondary-color, #764ba2) 100%));
      color: white;
      padding: var(--spacing-xxl, 4rem) var(--spacing-lg, 1.5rem);

      &.has-image {
        min-height: 500px;
      }
    }

    .hero-bg {
      position: absolute;
      inset: 0;
      background-size: cover;
      background-position: center;
      z-index: 1;
    }

    .hero-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(135deg, rgba(var(--primary-color-rgb, 102, 126, 234), 0.9) 0%, rgba(var(--secondary-color-rgb, 118, 75, 162), 0.85) 100%);
      z-index: 2;
    }

    .hero-content {
      position: relative;
      z-index: 3;
      text-align: center;
      max-width: 700px;
      width: 100%;
    }

    .hero-content h1 {
      font-size: clamp(2rem, 5vw, 3.5rem);
      font-weight: 800;
      margin: 0 0 var(--spacing-md, 1rem);
      line-height: 1.2;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
    }

    .hero-subtitle {
      font-size: 1.15rem;
      opacity: 0.95;
      margin: 0 0 var(--spacing-xl, 2rem);
      line-height: 1.6;
    }

    /* Search */
    .search-container {
      position: relative;
      max-width: 600px;
      margin: 0 auto;
    }

    .search-box {
      display: flex;
      align-items: center;
      background: white;
      border-radius: 60px;
      padding: 0.75rem 1.5rem;
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
      transition: all 0.3s;

      &.has-results {
        border-radius: 20px 20px 0 0;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
      }
    }

    .search-icon {
      color: var(--text-muted, #888);
      font-size: 1.5rem;
      margin-right: 0.75rem;
    }

    .search-input {
      flex: 1;
      border: none;
      outline: none;
      font-size: 1.1rem;
      color: var(--text-color, #1a1a2e);
      background: transparent;

      &::placeholder {
        color: var(--text-muted, #aaa);
      }
    }

    .clear-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border: none;
      background: var(--background-color, #f0f0f0);
      border-radius: 50%;
      cursor: pointer;
      color: var(--text-secondary, #666);
      transition: all 0.2s;

      &:hover {
        background: var(--error-color, #dc3545);
        color: white;
      }

      span {
        font-size: 1.1rem;
      }
    }

    .search-spinner {
      width: 24px;
      height: 24px;
      border: 3px solid var(--border-color, #e0e0e0);
      border-top-color: var(--primary-color, #667eea);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin-left: 0.75rem;
    }

    .search-results {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background: white;
      border-radius: 0 0 20px 20px;
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
      max-height: 400px;
      overflow-y: auto;
      z-index: 100;
    }

    .search-result-item {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem 1.5rem;
      text-decoration: none;
      color: inherit;
      transition: background 0.2s;
      border-bottom: 1px solid var(--border-color, #f0f0f0);

      &:hover {
        background: var(--background-color, #f8f9fa);
      }

      &:last-of-type {
        border-bottom: none;
      }
    }

    .result-image {
      width: 50px;
      height: 50px;
      border-radius: 10px;
      overflow: hidden;
      background: var(--background-color, #f0f0f0);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      span {
        font-size: 1.5rem;
        color: var(--text-muted, #aaa);
      }
    }

    .result-content {
      flex: 1;
      min-width: 0;
    }

    .result-title {
      display: block;
      font-weight: 600;
      color: var(--text-color, #1a1a2e);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .result-category {
      display: inline-block;
      font-size: 0.75rem;
      color: var(--primary-color, #667eea);
      background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
      padding: 0.2rem 0.6rem;
      border-radius: 50px;
      margin-top: 0.25rem;
    }

    .see-all-results {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      padding: 1rem;
      text-decoration: none;
      color: var(--primary-color, #667eea);
      font-weight: 600;
      border-top: 1px solid var(--border-color, #f0f0f0);
      transition: background 0.2s;

      &:hover {
        background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
      }

      span {
        font-size: 1.2rem;
      }
    }

    /* Quick Categories */
    .quick-categories {
      background: var(--surface-color, white);
      padding: var(--spacing-lg, 1.5rem) 0;
      border-bottom: 1px solid var(--border-color, #e8e8e8);
    }

    .categories-scroll {
      display: flex;
      gap: 1rem;
      overflow-x: auto;
      padding: 0.5rem 0;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .category-pill {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      padding: 0.6rem 1.25rem;
      background: var(--background-color, #f8f9fa);
      border-radius: 50px;
      text-decoration: none;
      color: var(--text-color, #1a1a2e);
      white-space: nowrap;
      transition: all 0.2s;
      border: 2px solid transparent;

      &:hover {
        background: var(--pill-color);
        color: white;
        transform: translateY(-2px);
        box-shadow: 0 4px 15px color-mix(in srgb, var(--pill-color) 30%, transparent);
      }
    }

    .pill-image {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      object-fit: cover;
    }

    .pill-icon {
      font-size: 1.25rem;
      color: var(--pill-color);
    }

    .category-pill:hover .pill-icon {
      color: white;
    }

    .pill-name {
      font-weight: 600;
      font-size: 0.9rem;
    }

    /* Category Sections */
    .category-section {
      padding: var(--spacing-xl, 2rem) 0;

      &:nth-child(odd) {
        background: var(--surface-color, white);
      }
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--spacing-lg, 1.5rem);
      flex-wrap: wrap;
      gap: 1rem;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .section-image {
      width: 56px;
      height: 56px;
      border-radius: 14px;
      object-fit: cover;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }

    .section-icon {
      font-size: 2.25rem;
      padding: 0.75rem;
      background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
      border-radius: 14px;
    }

    .header-text h2 {
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--text-color, #1a1a2e);
      margin: 0;
    }

    .section-description {
      font-size: 0.9rem;
      color: var(--text-secondary, #666);
      margin: 0.25rem 0 0;
      max-width: 400px;
    }

    .see-all {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      color: var(--section-color, var(--primary-color, #667eea));
      text-decoration: none;
      font-weight: 600;
      font-size: 0.95rem;
      padding: 0.5rem 1rem;
      border-radius: 50px;
      transition: all 0.2s;

      &:hover {
        background: var(--section-color, var(--primary-color, #667eea));
        color: white;
        gap: 0.5rem;
      }

      span {
        font-size: 1.25rem;
      }
    }

    /* Carousel */
    .posts-carousel {
      position: relative;
    }

    .carousel-track {
      display: flex;
      gap: var(--spacing-lg, 1.5rem);
      overflow-x: auto;
      scroll-behavior: smooth;
      scrollbar-width: none;
      padding: 0.5rem 0;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .carousel-item {
      flex: 0 0 300px;
      min-width: 300px;
    }

    .carousel-nav {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: var(--surface-color, white);
      border: 1px solid var(--border-color, #e0e0e0);
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10;
      transition: all 0.2s;

      &:hover {
        background: var(--section-color, var(--primary-color, #667eea));
        border-color: var(--section-color, var(--primary-color, #667eea));
        color: white;
        transform: translateY(-50%) scale(1.1);
      }

      &.prev {
        left: -24px;
      }

      &.next {
        right: -24px;
      }

      &.hidden {
        opacity: 0;
        pointer-events: none;
      }

      span {
        font-size: 1.5rem;
      }
    }

    /* Latest Section */
    .latest-section {
      padding: var(--spacing-xl, 2rem) 0;
      background: var(--surface-color, white);
    }

    .posts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: var(--spacing-xl, 2rem);
    }

    /* CTA Section */
    .cta-section {
      padding: var(--spacing-xxl, 4rem) 0;
      background: var(--gradient-primary, linear-gradient(135deg, var(--primary-color, #667eea) 0%, var(--secondary-color, #764ba2) 100%));
      text-align: center;
      color: white;
    }

    .cta-content h2 {
      font-size: 2rem;
      font-weight: 700;
      margin: 0 0 0.5rem;
    }

    .cta-content p {
      font-size: 1.1rem;
      opacity: 0.9;
      margin: 0 0 var(--spacing-lg, 1.5rem);
    }

    .cta-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 1rem 2rem;
      background: white;
      color: var(--primary-color, #667eea);
      text-decoration: none;
      border-radius: 50px;
      font-weight: 700;
      font-size: 1rem;
      transition: all 0.3s;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);

      &:hover {
        transform: translateY(-3px) scale(1.02);
        box-shadow: 0 8px 30px rgba(0, 0, 0, 0.2);
      }

      span {
        font-size: 1.2rem;
        transition: transform 0.3s;
      }

      &:hover span {
        transform: translateX(4px);
      }
    }

    /* Pagination */
    .pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: var(--spacing-md, 1rem);
      margin-top: var(--spacing-xl, 2rem);
    }

    .pagination-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      background: var(--surface-color, white);
      border: 1px solid var(--border-color, #e0e0e0);
      border-radius: 12px;
      cursor: pointer;
      color: var(--text-color, #1a1a2e);
      transition: all 0.2s;

      &:hover:not(:disabled) {
        background: var(--primary-color, #667eea);
        border-color: var(--primary-color, #667eea);
        color: white;
      }

      &:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      span {
        font-size: 1.5rem;
      }
    }

    .pagination-info {
      padding: 0.5rem 1.25rem;
      background: var(--background-color, #f5f7fa);
      border-radius: 50px;
      font-size: 0.9rem;
      font-weight: 500;
      color: var(--text-secondary, #666);
    }

    /* Loading & Error */
    .loading-screen {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 60vh;

      .spinner {
        width: 50px;
        height: 50px;
        border: 4px solid var(--border-color, #e0e0e0);
        border-top-color: var(--primary-color, #667eea);
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }

      p {
        margin-top: var(--spacing-md, 1rem);
        color: var(--text-muted, #888);
      }
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .error-screen {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 60vh;
      text-align: center;
      padding: var(--spacing-xl, 2rem);

      span {
        font-size: 4rem;
        color: var(--error-color, #dc3545);
        margin-bottom: var(--spacing-md, 1rem);
      }

      p {
        color: var(--text-muted, #888);
        margin-bottom: var(--spacing-lg, 1.5rem);
      }

      button {
        padding: 0.75rem 1.5rem;
        background: var(--primary-color, #667eea);
        color: white;
        border: none;
        border-radius: 50px;
        cursor: pointer;
        font-weight: 600;
      }
    }

    /* Responsive */
    @media (max-width: 1024px) {
      .carousel-nav {
        display: none;
      }

      .carousel-item {
        flex: 0 0 280px;
        min-width: 280px;
      }
    }

    @media (max-width: 768px) {
      .hero-section {
        min-height: 350px;
        padding: var(--spacing-xl, 2rem) var(--spacing-md, 1rem);
      }

      .hero-content h1 {
        font-size: 1.75rem;
      }

      .hero-subtitle {
        font-size: 1rem;
      }

      .search-box {
        padding: 0.5rem 1rem;
      }

      .section-header {
        flex-direction: column;
        align-items: flex-start;
      }

      .header-left {
        flex-wrap: wrap;
      }

      .carousel-item {
        flex: 0 0 260px;
        min-width: 260px;
      }

      .posts-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class HomeComponent implements OnInit, OnDestroy {
  private readonly publicApi = inject(PublicApiService);
  private readonly analytics = inject(AnalyticsService);
  private readonly blogTheme = inject(BlogThemeService);
  private readonly router = inject(Router);
  private readonly searchSubject = new Subject<string>();

  // Blog config from centralized service
  readonly blogConfig$ = this.blogTheme.blogConfig$;
  readonly blogSlug = this.blogTheme.blogSlug;
  
  readonly posts = signal<PostSummaryResponse[]>([]);
  readonly apiCategories = signal<CategoryResponse[]>([]);
  readonly pagination = signal<PageResponse<PostSummaryResponse> | null>(null);
  readonly currentPage = signal(0);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  // Search
  readonly searchQuery = signal('');
  readonly searchResults = signal<PostSummaryResponse[]>([]);
  readonly isSearching = signal(false);
  readonly showSearchResults = signal(false);

  // Hero config from variables (via centralized service)
  readonly heroTitle = computed(() => this.blogTheme.getVariable('--hero-title') || this.blogConfig$()?.blogName || 'Bem-vindo');
  readonly heroSubtitle = computed(() => this.blogTheme.getVariable('--hero-subtitle') || 'Descubra conteúdos incríveis');
  readonly heroBgImage = computed(() => this.blogTheme.getVariable('--hero-bg-image'));
  readonly heroCtaText = computed(() => this.blogTheme.getVariable('--hero-cta-text'));
  readonly heroCtaUrl = computed(() => this.blogTheme.getVariable('--hero-cta-url') || '#posts');
  readonly ctaTitle = computed(() => this.blogTheme.getVariable('--cta-title'));
  readonly ctaDescription = computed(() => this.blogTheme.getVariable('--cta-description'));

  // Posts grouped by category
  readonly categorySections = computed((): CategorySection[] => {
    const apiCats = this.apiCategories();
    
    if (apiCats.length === 0) return [];

    return apiCats
      .filter(cat => cat.active && cat.forPosts)
      .map(category => {
        const categoryPosts = this.posts().filter(post =>
          post.categories?.includes(category.name)
        );
        return { category, posts: categoryPosts };
      })
      .filter(section => section.posts.length >= 1)
      .sort((a, b) => {
        if (a.category.displayOrder !== b.category.displayOrder) {
          return a.category.displayOrder - b.category.displayOrder;
        }
        return b.posts.length - a.posts.length;
      });
  });

  constructor() {
    // Setup search with debounce
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(query => {
        if (!query || query.length < 2) {
          this.searchResults.set([]);
          this.isSearching.set(false);
          return of(null);
        }
        this.isSearching.set(true);
        return this.publicApi.searchPosts(this.blogSlug(), { q: query, size: 5 }).pipe(
          catchError(() => of({ content: [] }))
        );
      }),
      takeUntilDestroyed()
    ).subscribe(response => {
      if (response) {
        this.searchResults.set(response.content || []);
      }
      this.isSearching.set(false);
    });
  }

  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    // Blog config is already loaded via APP_INITIALIZER
    this.loadPosts();
    this.loadCategories();
    this.analytics.trackPageview(this.blogSlug());
    
    // Apply SEO for home page
    this.applySeo();
  }

  ngOnDestroy(): void {
    this.analytics.reset();
    this.seo.clearSchemas();
  }

  private applySeo(): void {
    const blogName = this.blogConfig$()?.blogName || 'Blog';
    const description = this.heroSubtitle() || 'Descubra conteúdos incríveis';
    
    // Set meta tags for home page
    this.seo.updateMetaTags({
      title: undefined, // Use default blog name
      description: description,
      type: 'website',
      canonicalUrl: '/'
    });
    
    // Add Website schema with search action
    this.seo.setWebsiteSchema();
    
    // Add Breadcrumb schema
    this.seo.setBreadcrumbSchema([
      { name: blogName, url: '/' }
    ]);
  }

  loadCategories(): void {
    this.publicApi.getCategories(this.blogSlug()).subscribe({
      next: (categories) => {
        this.apiCategories.set(categories);
      },
      error: () => {
        console.warn('Could not load categories from API');
      },
    });
  }

  loadPosts(page = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.currentPage.set(page);

    // Use domain-based API
    this.publicApi.getPostsByDomain(page, 50).subscribe({
      next: (response) => {
        this.posts.set(response.content);
        this.pagination.set(response);
        this.loading.set(false);
      },
      error: (err) => {
        // Fallback to slug-based if domain resolution fails
        this.publicApi.getPosts(this.blogSlug(), page, 50).subscribe({
          next: (response) => {
            this.posts.set(response.content);
            this.pagination.set(response);
            this.loading.set(false);
          },
          error: (fallbackErr) => {
            this.error.set('Erro ao carregar posts. Tente novamente.');
            this.loading.set(false);
            console.error(fallbackErr);
          },
        });
      },
    });
  }

  onSearchInput(query: string): void {
    this.searchQuery.set(query);
    this.searchSubject.next(query);
    this.showSearchResults.set(true);
  }

  onSearchBlur(): void {
    // Delay to allow click on results
    setTimeout(() => this.showSearchResults.set(false), 200);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.searchResults.set([]);
    this.showSearchResults.set(false);
  }

  getImageUrl(fileId: string): string {
    return `${environment.apiUrl}/api/v1/files/${fileId}/download`;
  }

  scrollCarousel(carousel: HTMLElement, direction: number): void {
    const track = carousel.querySelector('.carousel-track') as HTMLElement;
    if (track) {
      const scrollAmount = 320 * direction;
      track.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  }

  isAtStart(carousel: HTMLElement): boolean {
    const track = carousel.querySelector('.carousel-track') as HTMLElement;
    return track ? track.scrollLeft <= 0 : true;
  }

  isAtEnd(carousel: HTMLElement): boolean {
    const track = carousel.querySelector('.carousel-track') as HTMLElement;
    if (!track) return true;
    return track.scrollLeft + track.clientWidth >= track.scrollWidth - 10;
  }
}
