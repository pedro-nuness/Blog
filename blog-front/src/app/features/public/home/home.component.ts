import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PublicApiService, AnalyticsService, ThemeService } from '../../../core/services';
import { BlogConfigResponse, PageResponse, PostSummaryResponse } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { PostCardComponent } from '../post-card/post-card.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, PostCardComponent],
  template: `
    <div class="home-container">
      @if (loading()) {
        <div class="loading">
          <div class="spinner"></div>
          <p>Carregando posts...</p>
        </div>
      } @else if (error()) {
        <div class="error">
          <p>{{ error() }}</p>
          <button (click)="loadPosts()">Tentar novamente</button>
        </div>
      } @else {
        <header class="blog-header">
          <h1>{{ blogConfig()?.blogName || 'Blog' }}</h1>
        </header>

        <main class="posts-grid">
          @for (post of posts(); track post.id) {
            <app-post-card [post]="post" [blogSlug]="blogSlug" />
          } @empty {
            <div class="empty-state">
              <p>Nenhum post publicado ainda.</p>
            </div>
          }
        </main>

        @if (pagination()) {
          <nav class="pagination">
            <button 
              [disabled]="pagination()!.first" 
              (click)="loadPosts(currentPage() - 1)">
              ← Anterior
            </button>
            <span>Página {{ currentPage() + 1 }} de {{ pagination()!.totalPages }}</span>
            <button 
              [disabled]="pagination()!.last" 
              (click)="loadPosts(currentPage() + 1)">
              Próxima →
            </button>
          </nav>
        }
      }
    </div>
  `,
  styles: `
    .home-container {
      max-width: var(--container-max-width, 1200px);
      margin: 0 auto;
      padding: var(--spacing-xl, 2rem);
    }

    .blog-header {
      text-align: center;
      margin-bottom: 3rem;

      h1 {
        font-size: 2.5rem;
        color: var(--text-color, #1a1a2e);
        margin: 0;
      }
    }

    .posts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: var(--spacing-xl, 2rem);
    }

    .pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: var(--spacing-md, 1rem);
      margin-top: 3rem;
      padding: var(--spacing-md, 1rem);

      button {
        padding: 0.75rem 1.5rem;
        border: 1px solid var(--border-color, #e0e0e0);
        background: var(--surface-color, white);
        border-radius: var(--border-radius-md, 8px);
        cursor: pointer;
        transition: all var(--transition-normal, 0.2s);

        &:hover:not(:disabled) {
          background: var(--primary-color, #667eea);
          border-color: var(--primary-color, #667eea);
          color: white;
        }

        &:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      }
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
        border: 4px solid #f3f3f3;
        border-top: 4px solid var(--primary-color, #1a1a2e);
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

      p {
        color: #dc3545;
        margin-bottom: 1rem;
      }

      button {
        padding: 0.75rem 1.5rem;
        background: var(--primary-color, #1a1a2e);
        color: white;
        border: none;
        border-radius: 8px;
        cursor: pointer;
      }
    }

    .empty-state {
      grid-column: 1 / -1;
      text-align: center;
      padding: 3rem;
      color: #666;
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

  ngOnInit(): void {
    this.loadBlogConfig();
    this.loadPosts();
    // Track blog homepage visit
    this.analytics.trackPageview(this.blogSlug);
  }

  ngOnDestroy(): void {
    this.analytics.reset();
  }

  loadBlogConfig(): void {
    this.publicApi.getBlogConfig(this.blogSlug).subscribe({
      next: (config) => {
        this.blogConfig.set(config);
        // Apply white-label CSS variables from backend
        this.theme.applyBlogTheme(config);
      },
      error: () => {},
    });
  }

  loadPosts(page = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.currentPage.set(page);

    this.publicApi.getPosts(this.blogSlug, page, 9).subscribe({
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
}
