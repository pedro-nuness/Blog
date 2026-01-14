import { Component, inject, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PublicApiService, AnalyticsService, ThemeService } from '../../../core/services';
import { BlogConfigResponse, PageResponse, PostSummaryResponse } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { PostCardComponent } from '../post-card/post-card.component';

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
        <!-- Hero Section -->
        @if (heroEnabled()) {
          <section class="hero" [class.has-image]="heroBgImage()">
            @if (heroBgImage()) {
              <div class="hero-bg" [style.backgroundImage]="'url(' + heroBgImage() + ')'"></div>
              <div class="hero-overlay"></div>
            }
            <div class="hero-content">
              <h1 class="hero-title">{{ heroTitle() }}</h1>
              <p class="hero-subtitle">{{ heroSubtitle() }}</p>
              @if (heroCtaText()) {
                <a [href]="heroCtaUrl()" class="hero-cta">
                  {{ heroCtaText() }}
                  <span class="material-symbols-outlined">arrow_forward</span>
                </a>
              }
            </div>
          </section>
        }

        <!-- Featured Posts Section -->
        @if (featuredEnabled() && featuredPosts().length > 0) {
          <section class="featured-section">
            <div class="container">
              <div class="section-header">
                <h2>{{ featuredTitle() }}</h2>
                <div class="section-line"></div>
              </div>
              
              <div class="featured-grid">
                <!-- Main Featured Post -->
                @if (featuredPosts()[0]; as mainPost) {
                  <article class="featured-main">
                    <a [routerLink]="['/post', mainPost.slug]" class="featured-link">
                      @if (mainPost.featuredImageId) {
                        <div class="featured-image">
                          <img [src]="getImageUrl(mainPost.featuredImageId)" [alt]="mainPost.title" />
                        </div>
                      } @else {
                        <div class="featured-image placeholder">
                          <span class="material-symbols-outlined">article</span>
                        </div>
                      }
                      <div class="featured-overlay">
                        <span class="featured-badge">Destaque</span>
                        <h3>{{ mainPost.title }}</h3>
                        <p>{{ mainPost.excerpt }}</p>
                        <div class="featured-meta">
                          <span>{{ mainPost.authorName }}</span>
                          <span class="dot">•</span>
                          <time>{{ mainPost.publishedAt | date:'dd MMM yyyy' }}</time>
                        </div>
                      </div>
                    </a>
                  </article>
                }

                <!-- Secondary Featured Posts -->
                @if (featuredPosts().length > 1) {
                  <div class="featured-secondary">
                    @for (post of featuredPosts().slice(1, featuredCount()); track post.id) {
                      <article class="featured-card">
                        <a [routerLink]="['/post', post.slug]" class="featured-link">
                          @if (post.featuredImageId) {
                            <div class="featured-image">
                              <img [src]="getImageUrl(post.featuredImageId)" [alt]="post.title" />
                            </div>
                          } @else {
                            <div class="featured-image placeholder">
                              <span class="material-symbols-outlined">article</span>
                            </div>
                          }
                          <div class="featured-info">
                            <h4>{{ post.title }}</h4>
                            <time>{{ post.publishedAt | date:'dd MMM' }}</time>
                          </div>
                        </a>
                      </article>
                    }
                  </div>
                }
              </div>
            </div>
          </section>
        }

        <!-- Categories Filter -->
        @if (categoriesEnabled() && categories().length > 0) {
          <section class="categories-section">
            <div class="container">
              <div class="categories-wrapper" [class]="categoriesStyle()">
                <button 
                  class="category-item"
                  [class.active]="!selectedCategory()"
                  (click)="filterByCategory(null)">
                  Todos
                </button>
                @for (category of categories(); track category) {
                  <button 
                    class="category-item"
                    [class.active]="selectedCategory() === category"
                    (click)="filterByCategory(category)">
                    {{ category }}
                  </button>
                }
              </div>
            </div>
          </section>
        }

        <!-- Posts Grid Section -->
        <section class="posts-section" id="posts">
          <div class="container">
            <div class="section-header">
              <h2>{{ selectedCategory() || 'Últimos Posts' }}</h2>
              <div class="section-line"></div>
            </div>

            <div class="posts-grid">
              @for (post of filteredPosts(); track post.id) {
                <app-post-card [post]="post" [blogSlug]="blogSlug" />
              } @empty {
                <div class="empty-state">
                  <span class="material-symbols-outlined">inbox</span>
                  <h3>Nenhum post encontrado</h3>
                  <p>
                    @if (selectedCategory()) {
                      Não há posts na categoria "{{ selectedCategory() }}".
                    } @else {
                      Nenhum post publicado ainda. Volte em breve!
                    }
                  </p>
                  @if (selectedCategory()) {
                    <button (click)="filterByCategory(null)">Ver todos os posts</button>
                  }
                </div>
              }
            </div>

            <!-- Pagination -->
            @if (pagination() && pagination()!.totalPages > 1) {
              <nav class="pagination" aria-label="Navegação de páginas">
                <button 
                  class="pagination-btn"
                  [disabled]="pagination()!.first" 
                  (click)="loadPosts(currentPage() - 1)"
                  aria-label="Página anterior">
                  <span class="material-symbols-outlined">chevron_left</span>
                  Anterior
                </button>

                <div class="pagination-pages">
                  @for (page of paginationPages(); track page) {
                    @if (page === '...') {
                      <span class="pagination-ellipsis">...</span>
                    } @else {
                      <button 
                        class="pagination-page"
                        [class.active]="page === currentPage() + 1"
                        (click)="loadPosts(+page - 1)">
                        {{ page }}
                      </button>
                    }
                  }
                </div>

                <button 
                  class="pagination-btn"
                  [disabled]="pagination()!.last" 
                  (click)="loadPosts(currentPage() + 1)"
                  aria-label="Próxima página">
                  Próxima
                  <span class="material-symbols-outlined">chevron_right</span>
                </button>
              </nav>
            }
          </div>
        </section>

        <!-- Newsletter CTA Section -->
        @if (newsletterEnabled()) {
          <section class="newsletter-cta">
            <div class="container">
              <div class="newsletter-card">
                <div class="newsletter-icon">
                  <span class="material-symbols-outlined">mail</span>
                </div>
                <div class="newsletter-content">
                  <h3>{{ newsletterTitle() }}</h3>
                  <p>{{ newsletterSubtitle() }}</p>
                </div>
                <form class="newsletter-form" (submit)="subscribeNewsletter($event)">
                  <input 
                    type="email" 
                    [placeholder]="newsletterPlaceholder()" 
                    [(ngModel)]="newsletterEmail"
                    name="email"
                    required
                  />
                  <button type="submit">{{ newsletterButtonText() }}</button>
                </form>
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
    }

    .container {
      max-width: var(--container-max-width, 1200px);
      margin: 0 auto;
      padding: 0 var(--spacing-lg, 1.5rem);
    }

    .section-header {
      text-align: center;
      margin-bottom: var(--spacing-xl, 2rem);

      h2 {
        font-size: 1.75rem;
        color: var(--text-color, #1a1a2e);
        margin: 0 0 var(--spacing-sm, 0.5rem);
      }

      .section-line {
        width: 60px;
        height: 4px;
        background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
        margin: 0 auto;
        border-radius: 2px;
      }
    }

    /* Hero Section */
    .hero {
      position: relative;
      min-height: 400px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
      color: white;
      text-align: center;
      padding: var(--spacing-xl, 2rem);
      overflow: hidden;

      &.has-image {
        min-height: 500px;
      }
    }

    .hero-bg {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-size: cover;
      background-position: center;
      z-index: 1;
    }

    .hero-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: var(--hero-bg-overlay, rgba(26, 26, 46, 0.7));
      z-index: 2;
    }

    .hero-content {
      position: relative;
      z-index: 3;
      max-width: 800px;
    }

    .hero-title {
      font-size: clamp(2rem, 5vw, 3.5rem);
      font-weight: 700;
      margin: 0 0 var(--spacing-md, 1rem);
      line-height: 1.2;
      text-shadow: 0 2px 20px rgba(0, 0, 0, 0.3);
    }

    .hero-subtitle {
      font-size: clamp(1rem, 2vw, 1.25rem);
      opacity: 0.9;
      margin: 0 0 var(--spacing-lg, 1.5rem);
      line-height: var(--line-height-base, 1.6);
    }

    .hero-cta {
      display: inline-flex;
      align-items: center;
      gap: var(--spacing-sm, 0.5rem);
      padding: var(--spacing-md, 1rem) var(--spacing-lg, 1.5rem);
      background: var(--hero-cta-bg, white);
      color: var(--hero-cta-text, var(--primary-color, #667eea));
      text-decoration: none;
      border-radius: var(--border-radius-lg, 12px);
      font-weight: 600;
      transition: all var(--transition-normal, 0.2s);
      box-shadow: var(--shadow-lg, 0 4px 20px rgba(0, 0, 0, 0.2));

      &:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow-xl, 0 6px 30px rgba(0, 0, 0, 0.3));
      }

      span {
        font-size: 1.25rem;
      }
    }

    /* Featured Section */
    .featured-section {
      padding: var(--spacing-xl, 2rem) 0;
      background: var(--background-color, #f8f9fa);
    }

    .featured-grid {
      display: grid;
      grid-template-columns: 1.5fr 1fr;
      gap: var(--spacing-lg, 1.5rem);
    }

    .featured-main {
      .featured-link {
        display: block;
        position: relative;
        border-radius: var(--border-radius-lg, 12px);
        overflow: hidden;
        height: 100%;
        min-height: 400px;
        text-decoration: none;
        color: white;
      }

      .featured-image {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform var(--transition-slow, 0.5s);
        }

        &.placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
          
          span {
            font-size: 5rem;
            opacity: 0.5;
          }
        }
      }

      .featured-overlay {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        padding: var(--spacing-xl, 2rem);
        background: linear-gradient(transparent, rgba(0, 0, 0, 0.8));
      }

      .featured-badge {
        display: inline-block;
        padding: var(--spacing-xs, 0.25rem) var(--spacing-sm, 0.5rem);
        background: var(--primary-color, #667eea);
        border-radius: var(--border-radius-sm, 4px);
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-bottom: var(--spacing-sm, 0.5rem);
      }

      h3 {
        font-size: 1.5rem;
        margin: 0 0 var(--spacing-sm, 0.5rem);
        line-height: 1.3;
      }

      p {
        font-size: 0.95rem;
        opacity: 0.9;
        margin: 0 0 var(--spacing-sm, 0.5rem);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .featured-meta {
        font-size: 0.85rem;
        opacity: 0.8;
        display: flex;
        align-items: center;
        gap: var(--spacing-sm, 0.5rem);
      }

      &:hover .featured-image img {
        transform: scale(1.05);
      }
    }

    .featured-secondary {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-md, 1rem);
    }

    .featured-card {
      flex: 1;

      .featured-link {
        display: flex;
        gap: var(--spacing-md, 1rem);
        padding: var(--spacing-md, 1rem);
        background: var(--surface-color, white);
        border-radius: var(--border-radius-md, 8px);
        text-decoration: none;
        color: inherit;
        box-shadow: var(--shadow-sm, 0 2px 8px rgba(0, 0, 0, 0.08));
        transition: all var(--transition-normal, 0.2s);
        height: 100%;

        &:hover {
          transform: translateX(4px);
          box-shadow: var(--shadow-md, 0 4px 12px rgba(0, 0, 0, 0.1));
        }
      }

      .featured-image {
        width: 100px;
        height: 80px;
        border-radius: var(--border-radius-sm, 4px);
        overflow: hidden;
        flex-shrink: 0;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        &.placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
          
          span {
            font-size: 2rem;
            color: white;
            opacity: 0.7;
          }
        }
      }

      .featured-info {
        display: flex;
        flex-direction: column;
        justify-content: center;
        min-width: 0;

        h4 {
          font-size: 1rem;
          margin: 0 0 var(--spacing-xs, 0.25rem);
          color: var(--text-color, #1a1a2e);
          line-height: 1.3;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        time {
          font-size: 0.8rem;
          color: var(--text-muted, #888);
        }
      }
    }

    /* Categories Section */
    .categories-section {
      padding: var(--spacing-lg, 1.5rem) 0;
      background: var(--surface-color, white);
      border-bottom: 1px solid var(--border-color, #e0e0e0);
    }

    .categories-wrapper {
      display: flex;
      gap: var(--spacing-sm, 0.5rem);
      flex-wrap: wrap;
      justify-content: center;

      &.pills .category-item {
        padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
        border-radius: 50px;
        border: 1px solid var(--border-color, #e0e0e0);
        background: var(--surface-color, white);
        color: var(--text-color, #1a1a2e);
        cursor: pointer;
        font-size: 0.9rem;
        transition: all var(--transition-normal, 0.2s);

        &:hover {
          border-color: var(--primary-color, #667eea);
          color: var(--primary-color, #667eea);
        }

        &.active {
          background: var(--primary-color, #667eea);
          border-color: var(--primary-color, #667eea);
          color: white;
        }
      }

      &.tabs {
        border-bottom: 2px solid var(--border-color, #e0e0e0);
        padding-bottom: 0;
        gap: 0;

        .category-item {
          padding: var(--spacing-md, 1rem) var(--spacing-lg, 1.5rem);
          border: none;
          background: none;
          color: var(--text-muted, #888);
          cursor: pointer;
          font-size: 0.95rem;
          font-weight: 500;
          position: relative;
          transition: color var(--transition-normal, 0.2s);

          &::after {
            content: '';
            position: absolute;
            bottom: -2px;
            left: 0;
            right: 0;
            height: 2px;
            background: var(--primary-color, #667eea);
            transform: scaleX(0);
            transition: transform var(--transition-normal, 0.2s);
          }

          &:hover {
            color: var(--text-color, #1a1a2e);
          }

          &.active {
            color: var(--primary-color, #667eea);

            &::after {
              transform: scaleX(1);
            }
          }
        }
      }
    }

    /* Posts Section */
    .posts-section {
      padding: var(--spacing-xl, 2rem) 0;
    }

    .posts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: var(--spacing-xl, 2rem);
    }

    .empty-state {
      grid-column: 1 / -1;
      text-align: center;
      padding: var(--spacing-xl, 2rem);
      color: var(--text-muted, #888);

      span {
        font-size: 4rem;
        opacity: 0.3;
      }

      h3 {
        margin: var(--spacing-md, 1rem) 0 var(--spacing-sm, 0.5rem);
        color: var(--text-color, #1a1a2e);
      }

      p {
        margin: 0 0 var(--spacing-lg, 1.5rem);
      }

      button {
        padding: var(--spacing-sm, 0.5rem) var(--spacing-lg, 1.5rem);
        background: var(--primary-color, #667eea);
        color: white;
        border: none;
        border-radius: var(--border-radius-md, 8px);
        cursor: pointer;
        font-weight: 500;
        transition: all var(--transition-normal, 0.2s);

        &:hover {
          background: var(--secondary-color, #764ba2);
        }
      }
    }

    /* Pagination */
    .pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: var(--spacing-sm, 0.5rem);
      margin-top: var(--spacing-xl, 2rem);
      flex-wrap: wrap;
    }

    .pagination-btn {
      display: flex;
      align-items: center;
      gap: var(--spacing-xs, 0.25rem);
      padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
      border: 1px solid var(--border-color, #e0e0e0);
      background: var(--surface-color, white);
      border-radius: var(--border-radius-md, 8px);
      cursor: pointer;
      font-size: 0.9rem;
      color: var(--text-color, #1a1a2e);
      transition: all var(--transition-normal, 0.2s);

      &:hover:not(:disabled) {
        border-color: var(--primary-color, #667eea);
        color: var(--primary-color, #667eea);
      }

      &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      span {
        font-size: 1.25rem;
      }
    }

    .pagination-pages {
      display: flex;
      gap: var(--spacing-xs, 0.25rem);
    }

    .pagination-page {
      min-width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--border-color, #e0e0e0);
      background: var(--surface-color, white);
      border-radius: var(--border-radius-md, 8px);
      cursor: pointer;
      font-size: 0.9rem;
      color: var(--text-color, #1a1a2e);
      transition: all var(--transition-normal, 0.2s);

      &:hover {
        border-color: var(--primary-color, #667eea);
        color: var(--primary-color, #667eea);
      }

      &.active {
        background: var(--primary-color, #667eea);
        border-color: var(--primary-color, #667eea);
        color: white;
      }
    }

    .pagination-ellipsis {
      min-width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-muted, #888);
    }

    /* Newsletter CTA */
    .newsletter-cta {
      padding: var(--spacing-xl, 2rem) 0;
      background: var(--background-color, #f8f9fa);
    }

    .newsletter-card {
      display: flex;
      align-items: center;
      gap: var(--spacing-lg, 1.5rem);
      padding: var(--spacing-lg, 1.5rem) var(--spacing-xl, 2rem);
      background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
      border-radius: var(--border-radius-lg, 12px);
      color: white;
    }

    .newsletter-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 60px;
      height: 60px;
      background: rgba(255, 255, 255, 0.2);
      border-radius: var(--border-radius-md, 8px);
      flex-shrink: 0;

      span {
        font-size: 2rem;
      }
    }

    .newsletter-content {
      flex: 1;

      h3 {
        font-size: 1.25rem;
        margin: 0 0 var(--spacing-xs, 0.25rem);
      }

      p {
        margin: 0;
        opacity: 0.9;
        font-size: 0.95rem;
      }
    }

    .newsletter-form {
      display: flex;
      gap: var(--spacing-sm, 0.5rem);
      flex-shrink: 0;

      input {
        padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
        border: none;
        border-radius: var(--border-radius-md, 8px);
        font-size: 0.95rem;
        min-width: 250px;
        background: var(--newsletter-input-bg, white);
        color: var(--newsletter-input-text, var(--text-color, #1a1a2e));

        &:focus {
          outline: none;
          box-shadow: 0 0 0 3px var(--newsletter-input-focus, rgba(255, 255, 255, 0.3));
        }
      }

      button {
        padding: var(--spacing-sm, 0.5rem) var(--spacing-lg, 1.5rem);
        background: var(--newsletter-btn-bg, white);
        color: var(--newsletter-btn-text, var(--primary-color, #667eea));
        border: none;
        border-radius: var(--border-radius-md, 8px);
        cursor: pointer;
        font-weight: 600;
        white-space: nowrap;
        transition: all var(--transition-normal, 0.2s);

        &:hover {
          transform: translateY(-1px);
          box-shadow: var(--shadow-md, 0 4px 12px rgba(0, 0, 0, 0.2));
        }
      }
    }

    /* Loading & Error States */
    .loading-screen {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 60vh;

      .spinner {
        width: 48px;
        height: 48px;
        border: 4px solid var(--border-color, #e0e0e0);
        border-top-color: var(--primary-color, #667eea);
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      p {
        margin-top: var(--spacing-md, 1rem);
        color: var(--text-muted, #888);
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }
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
        padding: var(--spacing-sm, 0.5rem) var(--spacing-lg, 1.5rem);
        background: var(--primary-color, #667eea);
        color: white;
        border: none;
        border-radius: var(--border-radius-md, 8px);
        cursor: pointer;
        font-weight: 500;
      }
    }

    /* Responsive */
    @media (max-width: 992px) {
      .featured-grid {
        grid-template-columns: 1fr;
      }

      .featured-secondary {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media (max-width: 768px) {
      .featured-secondary {
        grid-template-columns: 1fr;
      }

      .newsletter-card {
        flex-direction: column;
        text-align: center;
      }

      .newsletter-form {
        width: 100%;
        flex-direction: column;

        input {
          min-width: unset;
          width: 100%;
        }
      }

      .pagination-btn span {
        display: none;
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
  private readonly theme = inject(ThemeService);

  readonly blogSlug = environment.defaultBlogSlug;
  readonly blogConfig = signal<BlogConfigResponse | null>(null);
  readonly posts = signal<PostSummaryResponse[]>([]);
  readonly pagination = signal<PageResponse<PostSummaryResponse> | null>(null);
  readonly currentPage = signal(0);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly selectedCategory = signal<string | null>(null);

  newsletterEmail = '';

  // Computed values from blog config
  readonly heroEnabled = computed(() => this.getVariable('--hero-enabled') !== 'false');
  readonly heroTitle = computed(() => this.getVariable('--hero-title') || this.blogConfig()?.blogName || 'Bem-vindo');
  readonly heroSubtitle = computed(() => this.getVariable('--hero-subtitle') || 'Descubra conteúdos incríveis');
  readonly heroBgImage = computed(() => this.getVariable('--hero-bg-image'));
  readonly heroCtaText = computed(() => this.getVariable('--hero-cta-text'));
  readonly heroCtaUrl = computed(() => this.getVariable('--hero-cta-url') || '#posts');

  readonly featuredEnabled = computed(() => this.getVariable('--featured-enabled') !== 'false');
  readonly featuredTitle = computed(() => this.getVariable('--featured-title') || 'Destaques');
  readonly featuredCount = computed(() => parseInt(this.getVariable('--featured-count') || '3', 10));
  readonly featuredPosts = computed(() => this.posts().slice(0, this.featuredCount()));

  readonly categoriesEnabled = computed(() => this.getVariable('--categories-enabled') !== 'false');
  readonly categoriesStyle = computed(() => this.getVariable('--categories-style') || 'pills');
  readonly categories = computed(() => {
    const uniqueCategories = new Set<string>();
    this.posts().forEach(post => {
      if (post.categories) {
        post.categories.forEach(cat => uniqueCategories.add(cat));
      }
    });
    return Array.from(uniqueCategories).sort();
  });

  readonly filteredPosts = computed(() => {
    const category = this.selectedCategory();
    const allPosts = this.posts();
    
    if (!category) {
      // Se featured está habilitado, não duplicar os posts
      if (this.featuredEnabled()) {
        return allPosts.slice(this.featuredCount());
      }
      return allPosts;
    }
    
    return allPosts.filter(post => 
      post.categories?.includes(category)
    );
  });

  readonly paginationPages = computed(() => {
    const total = this.pagination()?.totalPages || 0;
    const current = this.currentPage() + 1;
    const pages: (number | string)[] = [];

    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i);
    } else {
      pages.push(1);
      if (current > 3) pages.push('...');
      
      const start = Math.max(2, current - 1);
      const end = Math.min(total - 1, current + 1);
      
      for (let i = start; i <= end; i++) pages.push(i);
      
      if (current < total - 2) pages.push('...');
      pages.push(total);
    }

    return pages;
  });

  readonly newsletterEnabled = computed(() => this.getVariable('--newsletter-enabled') !== 'false');
  readonly newsletterTitle = computed(() => this.getVariable('--newsletter-title') || 'Fique por dentro');
  readonly newsletterSubtitle = computed(() => this.getVariable('--newsletter-subtitle') || 'Receba novidades');
  readonly newsletterPlaceholder = computed(() => this.getVariable('--newsletter-placeholder') || 'Seu email');
  readonly newsletterButtonText = computed(() => this.getVariable('--newsletter-button-text') || 'Inscrever');

  ngOnInit(): void {
    this.loadBlogConfig();
    this.loadPosts();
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

  loadPosts(page = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.currentPage.set(page);

    this.publicApi.getPosts(this.blogSlug, page, 12).subscribe({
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

  filterByCategory(category: string | null): void {
    this.selectedCategory.set(category);
  }

  subscribeNewsletter(event: Event): void {
    event.preventDefault();
    if (this.newsletterEmail.trim()) {
      console.log('Newsletter subscription:', this.newsletterEmail);
      this.newsletterEmail = '';
      alert('Inscrição realizada com sucesso!');
    }
  }
}
