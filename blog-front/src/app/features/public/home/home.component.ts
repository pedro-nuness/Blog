import { Component, inject, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PublicApiService, AnalyticsService, ThemeService } from '../../../core/services';
import { BlogConfigResponse, PageResponse, PostSummaryResponse, CategoryResponse } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { PostCardComponent } from '../post-card/post-card.component';

interface CategorySection {
  category: CategoryResponse;
  posts: PostSummaryResponse[];
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, PostCardComponent, RouterLink],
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
        <!-- Hero Banner -->
        @if (heroEnabled()) {
          <section class="hero-banner" [class.has-image]="heroBgImage()">
            @if (heroBgImage()) {
              <div class="hero-bg" [style.backgroundImage]="'url(' + heroBgImage() + ')'"></div>
              <div class="hero-overlay"></div>
            }
            <div class="hero-content">
              <span class="hero-badge">🔥 Em destaque</span>
              <h1>{{ heroTitle() }}</h1>
              <p>{{ heroSubtitle() }}</p>
              @if (heroCtaText()) {
                <a [href]="heroCtaUrl()" class="hero-cta-btn">
                  {{ heroCtaText() }}
                  <span class="material-symbols-outlined">arrow_forward</span>
                </a>
              }
            </div>
          </section>
        }

        <!-- Quick Categories Bar -->
        @if (apiCategories().length > 0) {
          <section class="quick-categories">
            <div class="container">
              <div class="categories-scroll">
                <button 
                  class="category-chip"
                  [class.active]="!selectedCategory()"
                  (click)="filterByCategory(null)">
                  <span class="material-symbols-outlined">grid_view</span>
                  Todos
                </button>
                @for (category of apiCategories(); track category.id) {
                  <button 
                    class="category-chip"
                    [class.active]="selectedCategory()?.id === category.id"
                    (click)="filterByCategory(category)"
                    [style.--category-color]="category.color || 'var(--primary-color)'">
                    <span class="material-symbols-outlined">{{ category.icon || 'folder' }}</span>
                    {{ category.name }}
                  </button>
                }
              </div>
            </div>
          </section>
        }

        <!-- Featured Spotlight -->
        @if (featuredPosts().length > 0 && !selectedCategory()) {
          <section class="spotlight-section">
            <div class="container">
              <div class="spotlight-grid">
                <!-- Main Spotlight -->
                @if (featuredPosts()[0]; as mainPost) {
                  <article class="spotlight-main">
                    <a [routerLink]="['/post', mainPost.slug]" class="spotlight-link">
                      <div class="spotlight-image">
                        @if (mainPost.featuredImageId) {
                          <img [src]="getImageUrl(mainPost.featuredImageId)" [alt]="mainPost.title" />
                        } @else {
                          <div class="placeholder-bg">
                            <span class="material-symbols-outlined">auto_stories</span>
                          </div>
                        }
                        <div class="spotlight-badges">
                          <span class="badge hot">🔥 HOT</span>
                          @if (mainPost.categories?.[0]) {
                            <span class="badge category">{{ mainPost.categories![0] }}</span>
                          }
                        </div>
                      </div>
                      <div class="spotlight-content">
                        <h2>{{ mainPost.title }}</h2>
                        <p>{{ mainPost.excerpt }}</p>
                        <div class="spotlight-meta">
                          <span class="author">
                            <span class="material-symbols-outlined">person</span>
                            {{ mainPost.authorName }}
                          </span>
                          <span class="date">
                            <span class="material-symbols-outlined">schedule</span>
                            {{ mainPost.publishedAt | date:'dd MMM yyyy' }}
                          </span>
                        </div>
                        <span class="read-more">
                          Ler artigo completo
                          <span class="material-symbols-outlined">arrow_forward</span>
                        </span>
                      </div>
                    </a>
                  </article>
                }

                <!-- Side Spotlights -->
                <div class="spotlight-side">
                  @for (post of featuredPosts().slice(1, 4); track post.id) {
                    <article class="spotlight-card">
                      <a [routerLink]="['/post', post.slug]" class="card-link">
                        <div class="card-image">
                          @if (post.featuredImageId) {
                            <img [src]="getImageUrl(post.featuredImageId)" [alt]="post.title" />
                          } @else {
                            <div class="placeholder-bg">
                              <span class="material-symbols-outlined">article</span>
                            </div>
                          }
                          @if (post.categories?.[0]) {
                            <span class="card-badge">{{ post.categories![0] }}</span>
                          }
                        </div>
                        <div class="card-content">
                          <h3>{{ post.title }}</h3>
                          <span class="card-date">{{ post.publishedAt | date:'dd MMM' }}</span>
                        </div>
                      </a>
                    </article>
                  }
                </div>
              </div>
            </div>
          </section>
        }

        <!-- Category Sections (Store-like) -->
        @if (!selectedCategory()) {
          @for (section of categorySections(); track section.category.id) {
            <section class="category-section" [style.--section-color]="section.category.color || 'var(--primary-color)'">
              <div class="container">
                <div class="section-header">
                  <div class="header-left">
                    <span class="section-icon material-symbols-outlined" [style.color]="section.category.color || 'var(--primary-color)'">{{ section.category.icon || 'folder' }}</span>
                    <h2>{{ section.category.name }}</h2>
                    <span class="post-count">{{ section.posts.length }} posts</span>
                  </div>
                  <a [routerLink]="[]" class="see-all" (click)="filterByCategory(section.category)">
                    Ver todos
                    <span class="material-symbols-outlined">chevron_right</span>
                  </a>
                </div>
                
                <div class="posts-carousel">
                  @for (post of section.posts.slice(0, 6); track post.id) {
                    <app-post-card [post]="post" [blogSlug]="blogSlug" class="carousel-item" />
                  }
                </div>
              </div>
            </section>
          }
        }

        <!-- Filtered Posts View -->
        @if (selectedCategory()) {
          <section class="filtered-section">
            <div class="container">
              <div class="filtered-header">
                <div class="header-info">
                  <button class="back-btn" (click)="filterByCategory(null)">
                    <span class="material-symbols-outlined">arrow_back</span>
                  </button>
                  <h2 [style.color]="selectedCategory()?.color || 'inherit'">
                    @if (selectedCategory()?.icon) {
                      <span class="material-symbols-outlined" style="margin-right: 8px;">{{ selectedCategory()!.icon }}</span>
                    }
                    {{ selectedCategory()?.name }}
                  </h2>
                  <span class="results-count">{{ filteredPosts().length }} resultados</span>
                </div>
              </div>

              <div class="posts-grid">
                @for (post of filteredPosts(); track post.id) {
                  <app-post-card [post]="post" [blogSlug]="blogSlug" />
                } @empty {
                  <div class="empty-state">
                    <span class="material-symbols-outlined">search_off</span>
                    <h3>Nenhum post encontrado</h3>
                    <p>Não há posts na categoria "{{ selectedCategory()?.name }}".</p>
                    <button (click)="filterByCategory(null)">Ver todos os posts</button>
                  </div>
                }
              </div>
            </div>
          </section>
        }

        <!-- Latest Posts (when no category selected) -->
        @if (!selectedCategory() && posts().length > 0) {
          <section class="latest-section">
            <div class="container">
              <div class="section-header">
                <div class="header-left">
                  <span class="section-icon material-symbols-outlined">schedule</span>
                  <h2>{{ categorySections().length > 0 ? 'Últimas Publicações' : 'Todos os Posts' }}</h2>
                </div>
                @if (pagination() && pagination()!.totalPages > 1) {
                  <a routerLink="/posts" class="see-all">
                    Ver arquivo completo
                    <span class="material-symbols-outlined">chevron_right</span>
                  </a>
                }
              </div>
              
              <div class="posts-grid">
                @for (post of (categorySections().length > 0 ? latestPosts() : posts()); track post.id) {
                  <app-post-card [post]="post" [blogSlug]="blogSlug" />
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

        <!-- Trending Tags -->
        @if (trendingTags().length > 0 && !selectedCategory()) {
          <section class="trending-section">
            <div class="container">
              <div class="trending-header">
                <span class="material-symbols-outlined">trending_up</span>
                <h3>Trending Topics</h3>
              </div>
              <div class="trending-tags">
                @for (tag of trendingTags(); track tag) {
                  <button class="trending-tag" (click)="filterByCategory(tag)">
                    #{{ tag }}
                  </button>
                }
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
      background: var(--background-color, #f5f7fa);
    }

    .container {
      max-width: var(--container-max-width, 1280px);
      margin: 0 auto;
      padding: 0 var(--spacing-lg, 1.5rem);
    }

    /* Hero Banner */
    .hero-banner {
      position: relative;
      min-height: 350px;
      display: flex;
      align-items: center;
      background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
      color: white;
      overflow: hidden;

      &.has-image {
        min-height: 450px;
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
      background: linear-gradient(135deg, rgba(102, 126, 234, 0.9) 0%, rgba(118, 75, 162, 0.85) 100%);
      z-index: 2;
    }

    .hero-content {
      position: relative;
      z-index: 3;
      max-width: 700px;
      padding: var(--spacing-xl, 2rem);
      padding-left: 5%;
    }

    .hero-badge {
      display: inline-block;
      padding: 0.4rem 1rem;
      background: rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(10px);
      border-radius: 50px;
      font-size: 0.85rem;
      font-weight: 600;
      margin-bottom: var(--spacing-md, 1rem);
    }

    .hero-content h1 {
      font-size: clamp(1.8rem, 4vw, 3rem);
      font-weight: 800;
      margin: 0 0 var(--spacing-md, 1rem);
      line-height: 1.2;
    }

    .hero-content p {
      font-size: 1.1rem;
      opacity: 0.9;
      margin: 0 0 var(--spacing-lg, 1.5rem);
      line-height: 1.6;
    }

    .hero-cta-btn {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.875rem 1.75rem;
      background: white;
      color: var(--primary-color, #667eea);
      text-decoration: none;
      border-radius: 50px;
      font-weight: 700;
      font-size: 0.95rem;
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

    /* Quick Categories Bar */
    .quick-categories {
      background: var(--surface-color, white);
      border-bottom: 1px solid var(--border-color, #e0e0e0);
      padding: var(--spacing-md, 1rem) 0;
      position: sticky;
      top: 0;
      z-index: 100;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
    }

    .categories-scroll {
      display: flex;
      gap: 0.75rem;
      overflow-x: auto;
      padding: 0.25rem;
      scrollbar-width: none;

      &::-webkit-scrollbar {
        display: none;
      }
    }

    .category-chip {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.65rem 1.25rem;
      background: var(--background-color, #f5f7fa);
      border: 2px solid transparent;
      border-radius: 50px;
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--text-secondary, #666);
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.2s;

      span {
        font-size: 1.1rem;
      }

      &:hover {
        background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
        color: var(--primary-color, #667eea);
        border-color: var(--primary-color, #667eea);
      }

      &.active {
        background: var(--primary-color, #667eea);
        color: white;
        border-color: var(--primary-color, #667eea);
      }
    }

    /* Spotlight Section */
    .spotlight-section {
      padding: var(--spacing-xl, 2rem) 0;
      background: var(--surface-color, white);
    }

    .spotlight-grid {
      display: grid;
      grid-template-columns: 1.6fr 1fr;
      gap: var(--spacing-lg, 1.5rem);
    }

    .spotlight-main {
      .spotlight-link {
        display: block;
        border-radius: 16px;
        overflow: hidden;
        background: var(--surface-color, white);
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
        text-decoration: none;
        color: inherit;
        transition: all 0.3s;

        &:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
        }
      }

      .spotlight-image {
        position: relative;
        height: 320px;
        overflow: hidden;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s;
        }

        .placeholder-bg {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
          
          span {
            font-size: 5rem;
            color: white;
            opacity: 0.5;
          }
        }
      }

      &:hover .spotlight-image img {
        transform: scale(1.05);
      }

      .spotlight-badges {
        position: absolute;
        top: 1rem;
        left: 1rem;
        display: flex;
        gap: 0.5rem;
      }

      .badge {
        padding: 0.4rem 0.8rem;
        border-radius: 6px;
        font-size: 0.75rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.5px;

        &.hot {
          background: #ff4757;
          color: white;
        }

        &.category {
          background: rgba(0, 0, 0, 0.7);
          color: white;
        }
      }

      .spotlight-content {
        padding: var(--spacing-lg, 1.5rem);

        h2 {
          font-size: 1.5rem;
          font-weight: 700;
          margin: 0 0 0.75rem;
          color: var(--text-color, #1a1a2e);
          line-height: 1.3;
        }

        p {
          color: var(--text-secondary, #666);
          margin: 0 0 1rem;
          line-height: 1.6;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      }

      .spotlight-meta {
        display: flex;
        gap: 1.5rem;
        margin-bottom: 1rem;
        font-size: 0.85rem;
        color: var(--text-muted, #888);

        span {
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }

        .material-symbols-outlined {
          font-size: 1rem;
        }
      }

      .read-more {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        color: var(--primary-color, #667eea);
        font-weight: 600;
        font-size: 0.95rem;

        span {
          font-size: 1.1rem;
          transition: transform 0.2s;
        }
      }

      &:hover .read-more span {
        transform: translateX(4px);
      }
    }

    .spotlight-side {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-md, 1rem);
    }

    .spotlight-card {
      flex: 1;

      .card-link {
        display: flex;
        gap: 1rem;
        padding: 1rem;
        background: var(--surface-color, white);
        border-radius: 12px;
        box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
        text-decoration: none;
        color: inherit;
        transition: all 0.2s;
        height: 100%;

        &:hover {
          transform: translateX(6px);
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
        }
      }

      .card-image {
        position: relative;
        width: 110px;
        height: 85px;
        border-radius: 8px;
        overflow: hidden;
        flex-shrink: 0;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .placeholder-bg {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
          
          span {
            font-size: 2rem;
            color: white;
            opacity: 0.6;
          }
        }

        .card-badge {
          position: absolute;
          top: 0.4rem;
          left: 0.4rem;
          padding: 0.2rem 0.5rem;
          background: rgba(0, 0, 0, 0.7);
          color: white;
          border-radius: 4px;
          font-size: 0.65rem;
          font-weight: 600;
          text-transform: uppercase;
        }
      }

      .card-content {
        display: flex;
        flex-direction: column;
        justify-content: center;
        min-width: 0;

        h3 {
          font-size: 0.95rem;
          font-weight: 600;
          margin: 0 0 0.4rem;
          color: var(--text-color, #1a1a2e);
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .card-date {
          font-size: 0.8rem;
          color: var(--text-muted, #888);
        }
      }
    }

    /* Category Sections */
    .category-section {
      padding: var(--spacing-xl, 2rem) 0;
      border-bottom: 1px solid var(--border-color, #e0e0e0);

      &:nth-child(even) {
        background: var(--surface-color, white);
      }
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--spacing-lg, 1.5rem);
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 0.75rem;

      .section-icon {
        font-size: 1.75rem;
        color: var(--primary-color, #667eea);
      }

      h2 {
        font-size: 1.4rem;
        font-weight: 700;
        color: var(--text-color, #1a1a2e);
        margin: 0;
      }

      .post-count {
        padding: 0.25rem 0.75rem;
        background: var(--background-color, #f5f7fa);
        color: var(--text-muted, #888);
        border-radius: 50px;
        font-size: 0.8rem;
        font-weight: 500;
      }
    }

    .see-all {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      color: var(--primary-color, #667eea);
      text-decoration: none;
      font-weight: 600;
      font-size: 0.95rem;
      transition: gap 0.2s;

      &:hover {
        gap: 0.5rem;
      }

      span {
        font-size: 1.25rem;
      }
    }

    .posts-carousel {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: var(--spacing-lg, 1.5rem);
    }

    /* Filtered Section */
    .filtered-section {
      padding: var(--spacing-xl, 2rem) 0;
    }

    .filtered-header {
      margin-bottom: var(--spacing-lg, 1.5rem);
    }

    .header-info {
      display: flex;
      align-items: center;
      gap: 1rem;

      h2 {
        font-size: 1.5rem;
        font-weight: 700;
        color: var(--text-color, #1a1a2e);
        margin: 0;
      }

      .results-count {
        padding: 0.35rem 1rem;
        background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
        color: var(--primary-color, #667eea);
        border-radius: 50px;
        font-size: 0.85rem;
        font-weight: 600;
      }
    }

    .back-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      background: var(--surface-color, white);
      border: 1px solid var(--border-color, #e0e0e0);
      border-radius: 10px;
      cursor: pointer;
      color: var(--text-color, #1a1a2e);
      transition: all 0.2s;

      &:hover {
        background: var(--primary-color, #667eea);
        border-color: var(--primary-color, #667eea);
        color: white;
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

    /* Trending Section */
    .trending-section {
      padding: var(--spacing-lg, 1.5rem) 0;
      background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
    }

    .trending-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: var(--spacing-md, 1rem);
      color: white;

      span {
        font-size: 1.5rem;
      }

      h3 {
        font-size: 1.1rem;
        font-weight: 700;
        margin: 0;
      }
    }

    .trending-tags {
      display: flex;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .trending-tag {
      padding: 0.5rem 1.25rem;
      background: rgba(255, 255, 255, 0.15);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 50px;
      color: white;
      font-size: 0.9rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: white;
        color: var(--primary-color, #667eea);
        transform: translateY(-2px);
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

    /* Empty State */
    .empty-state {
      grid-column: 1 / -1;
      text-align: center;
      padding: var(--spacing-xxl, 4rem) var(--spacing-xl, 2rem);

      span {
        font-size: 4rem;
        color: var(--text-muted, #888);
        opacity: 0.4;
      }

      h3 {
        font-size: 1.25rem;
        margin: var(--spacing-md, 1rem) 0 0.5rem;
        color: var(--text-color, #1a1a2e);
      }

      p {
        color: var(--text-muted, #888);
        margin: 0 0 var(--spacing-lg, 1.5rem);
      }

      button {
        padding: 0.75rem 1.5rem;
        background: var(--primary-color, #667eea);
        color: white;
        border: none;
        border-radius: 50px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;

        &:hover {
          background: var(--secondary-color, #764ba2);
          transform: translateY(-2px);
        }
      }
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
      .spotlight-grid {
        grid-template-columns: 1fr;
      }

      .spotlight-side {
        flex-direction: row;
        overflow-x: auto;
        gap: 1rem;
        padding-bottom: 0.5rem;
      }

      .spotlight-card {
        flex: 0 0 280px;
      }
    }

    @media (max-width: 768px) {
      .hero-content {
        padding: var(--spacing-lg, 1.5rem);
        text-align: center;
        padding-left: var(--spacing-lg, 1.5rem);
      }

      .spotlight-main .spotlight-image {
        height: 220px;
      }

      .spotlight-side {
        flex-direction: column;
      }

      .spotlight-card {
        flex: 1;
      }

      .section-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.75rem;
      }

      .posts-grid,
      .posts-carousel {
        grid-template-columns: 1fr;
      }

      .header-info {
        flex-wrap: wrap;
      }
    }
  `,
})
export class HomeComponent implements OnInit, OnDestroy {
  private readonly publicApi = inject(PublicApiService);
  private readonly analytics = inject(AnalyticsService);
  private readonly theme = inject(ThemeService);

  readonly blogSlug = environment.defaultBlogSlug;
  readonly blogConfig = signal<BlogConfigResponse | null>(null);
  readonly posts = signal<PostSummaryResponse[]>([]);
  readonly apiCategories = signal<CategoryResponse[]>([]);
  readonly pagination = signal<PageResponse<PostSummaryResponse> | null>(null);
  readonly currentPage = signal(0);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly selectedCategory = signal<CategoryResponse | null>(null);

  // Hero config from variables
  readonly heroEnabled = computed(() => this.getVariable('--hero-enabled') !== 'false');
  readonly heroTitle = computed(() => this.getVariable('--hero-title') || this.blogConfig()?.blogName || 'Bem-vindo');
  readonly heroSubtitle = computed(() => this.getVariable('--hero-subtitle') || 'Descubra conteúdos incríveis sobre os melhores produtos');
  readonly heroBgImage = computed(() => this.getVariable('--hero-bg-image'));
  readonly heroCtaText = computed(() => this.getVariable('--hero-cta-text'));
  readonly heroCtaUrl = computed(() => this.getVariable('--hero-cta-url') || '#posts');

  // Featured posts (top 4)
  readonly featuredPosts = computed(() => {
    const featured = this.posts().filter(p => p.featured);
    if (featured.length >= 4) return featured.slice(0, 4);
    // Fill with non-featured posts if not enough featured
    const remaining = this.posts().filter(p => !p.featured);
    return [...featured, ...remaining].slice(0, 4);
  });

  // All unique categories from posts (fallback)
  readonly categories = computed(() => {
    const uniqueCategories = new Set<string>();
    this.posts().forEach(post => {
      if (post.categories) {
        post.categories.forEach(cat => uniqueCategories.add(cat));
      }
    });
    return Array.from(uniqueCategories).sort();
  });

  // Posts grouped by category (for store-like sections)
  readonly categorySections = computed((): CategorySection[] => {
    const apiCats = this.apiCategories();
    
    // Use API categories if available
    if (apiCats.length > 0) {
      return apiCats
        .filter(cat => cat.active)
        .map(category => {
          const categoryPosts = this.posts().filter(post =>
            post.categories?.includes(category.name)
          );
          return { category, posts: categoryPosts };
        })
        .filter(section => section.posts.length >= 1) // Show sections with posts
        .sort((a, b) => {
          // Sort by displayOrder first, then by post count
          if (a.category.displayOrder !== b.category.displayOrder) {
            return a.category.displayOrder - b.category.displayOrder;
          }
          return b.posts.length - a.posts.length;
        })
        .slice(0, 6); // Max 6 category sections
    }

    // Fallback to extracting from posts
    const categoryMap = new Map<string, PostSummaryResponse[]>();
    
    this.posts().forEach(post => {
      if (post.categories) {
        post.categories.forEach(cat => {
          const existing = categoryMap.get(cat) || [];
          if (!existing.find(p => p.id === post.id)) {
            existing.push(post);
            categoryMap.set(cat, existing);
          }
        });
      }
    });

    // Create fallback category objects
    return Array.from(categoryMap.entries())
      .map(([name, posts]) => ({
        category: {
          id: name,
          name,
          slug: name.toLowerCase(),
          description: null,
          icon: this.getCategoryIcon(name),
          color: null,
          imageId: null,
          imageUrl: null,
          displayOrder: 0,
          active: true,
          featured: false,
          postCount: posts.length,
          createdAt: '',
          updatedAt: ''
        } as CategoryResponse,
        posts
      }))
      .filter(section => section.posts.length >= 2)
      .sort((a, b) => b.posts.length - a.posts.length)
      .slice(0, 5);
  });

  // Filtered posts when category is selected
  readonly filteredPosts = computed(() => {
    const category = this.selectedCategory();
    if (!category) return [];
    
    return this.posts().filter(post => 
      post.categories?.includes(category.name)
    );
  });

  // Latest posts (excluding featured if we have enough)
  readonly latestPosts = computed(() => {
    const allPosts = this.posts();
    // If we have category sections, skip featured posts
    if (this.categorySections().length > 0 && allPosts.length > 4) {
      return allPosts.slice(4, 16);
    }
    // If no categories, show all posts (excluding just the spotlight if we have 4+)
    if (allPosts.length >= 4) {
      return allPosts.slice(4);
    }
    // If very few posts, show all of them
    return allPosts;
  });

  // Trending tags - use API categories if available
  readonly trendingTags = computed<Array<CategoryResponse | { id: string; name: string; slug: string; color: null }>>(() => {
    const apiCats = this.apiCategories();
    if (apiCats.length > 0) {
      return apiCats.slice(0, 8);
    }
    return this.categories().slice(0, 8).map(name => ({
      id: name,
      name,
      slug: name.toLowerCase(),
      color: null
    }));
  });

  // Category icons mapping
  private readonly categoryIcons: Record<string, string> = {
    'tecnologia': 'devices',
    'beleza': 'spa',
    'saúde': 'health_and_safety',
    'casa': 'home',
    'moda': 'checkroom',
    'esporte': 'sports_soccer',
    'games': 'sports_esports',
    'livros': 'menu_book',
    'música': 'music_note',
    'viagem': 'flight',
    'comida': 'restaurant',
    'pets': 'pets',
    'kids': 'child_care',
    'auto': 'directions_car',
    'jardim': 'yard',
    'default': 'category'
  };

  ngOnInit(): void {
    this.loadBlogConfig();
    this.loadPosts();
    this.loadCategories();
    this.analytics.trackPageview(this.blogSlug);
  }

  ngOnDestroy(): void {
    this.analytics.reset();
  }

  loadBlogConfig(): void {
    this.publicApi.getBlogConfig(this.blogSlug).subscribe({
      next: (config) => {
        this.blogConfig.set(config);
        this.theme.applyBlogTheme(config);
      },
      error: () => {},
    });
  }

  loadCategories(): void {
    this.publicApi.getCategories(this.blogSlug).subscribe({
      next: (categories) => {
        this.apiCategories.set(categories);
      },
      error: () => {
        // Fallback to extracting from posts
        console.warn('Could not load categories from API');
      },
    });
  }

  loadPosts(page = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.currentPage.set(page);

    this.publicApi.getPosts(this.blogSlug, page, 24).subscribe({
      next: (response) => {
        this.posts.set(response.content);
        this.pagination.set(response);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set('Erro ao carregar posts. Tente novamente.');
        this.loading.set(false);
        console.error(err);
      },
    });
  }

  private getVariable(key: string): string {
    const variables = this.blogConfig()?.variables;
    if (variables && variables[key]) {
      return variables[key];
    }
    return '';
  }

  getImageUrl(fileId: string): string {
    return `${environment.apiUrl}/api/v1/files/${fileId}/download`;
  }

  getCategoryIcon(category: string): string {
    const normalized = category.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return this.categoryIcons[normalized] || this.categoryIcons['default'];
  }

  filterByCategory(category: CategoryResponse | { id: string; name: string; slug: string; color: null } | null): void {
    this.selectedCategory.set(category as CategoryResponse | null);
    // Scroll to top when filtering
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
