import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminApiService, AuthService} from '../../../core';
import { BlogResponse, PostResponse, PageResponse } from '../../../core';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="dashboard">
      <header class="page-header">
        <h1>Dashboard</h1>
        <p>Bem-vindo, {{ authService.user()?.fullName }}!</p>
      </header>

      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-icon">📄</span>
          <div class="stat-info">
            <span class="stat-value">{{ totalPosts() }}</span>
            <span class="stat-label">Posts</span>
          </div>
        </div>
        
        @if (authService.isSuperAdmin()) {
          <div class="stat-card">
            <span class="stat-icon">🌐</span>
            <div class="stat-info">
              <span class="stat-value">{{ blogs().length }}</span>
              <span class="stat-label">Blogs</span>
            </div>
          </div>
        }

        <div class="stat-card">
          <span class="stat-icon">✅</span>
          <div class="stat-info">
            <span class="stat-value">{{ publishedPosts() }}</span>
            <span class="stat-label">Publicados</span>
          </div>
        </div>

        <div class="stat-card">
          <span class="stat-icon">📝</span>
          <div class="stat-info">
            <span class="stat-value">{{ draftPosts() }}</span>
            <span class="stat-label">Rascunhos</span>
          </div>
        </div>
      </div>

      <div class="content-grid">
        <section class="recent-posts">
          <div class="section-header">
            <h2>Posts Recentes</h2>
            <a routerLink="/admin/posts" class="view-all">Ver todos →</a>
          </div>
          
          @if (loading()) {
            <div class="loading">Carregando...</div>
          } @else {
            <div class="posts-list">
              @for (post of recentPosts(); track post.id) {
                <div class="post-item">
                  <div class="post-info">
                    <h3>{{ post.title }}</h3>
                    <span class="post-meta">
                      {{ post.authorName }} • 
                      <span class="status" [class]="post.status.toLowerCase()">
                        {{ getStatusLabel(post.status) }}
                      </span>
                    </span>
                  </div>
                  <a [routerLink]="['/admin/posts', post.blogSlug, post.slug, 'edit']" class="btn-edit">
                    Editar
                  </a>
                </div>
              } @empty {
                <p class="empty">Nenhum post criado ainda.</p>
              }
            </div>
          }
        </section>

        <section class="quick-actions">
          <h2>Ações Rápidas</h2>
          <div class="actions-list">
            <a routerLink="/admin/posts/new" class="action-btn">
              <span class="icon">➕</span>
              Novo Post
            </a>
            <a routerLink="/admin/files" class="action-btn">
              <span class="icon">📤</span>
              Upload de Arquivo
            </a>
            @if (authService.isSuperAdmin()) {
              <a routerLink="/admin/blogs/new" class="action-btn">
                <span class="icon">🌐</span>
                Novo Blog
              </a>
            }
            <a href="/" target="_blank" class="action-btn">
              <span class="icon">👁️</span>
              Ver Site
            </a>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: `
    .dashboard {
      padding: 2rem;
    }

    .page-header {
      margin-bottom: 2rem;

      h1 {
        margin: 0 0 0.5rem;
        font-size: 1.75rem;
        color: #1a1a2e;
      }

      p {
        margin: 0;
        color: #666;
      }
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
    }

    .stat-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);

      .stat-icon {
        font-size: 2rem;
      }

      .stat-info {
        display: flex;
        flex-direction: column;
      }

      .stat-value {
        font-size: 1.75rem;
        font-weight: 700;
        color: #1a1a2e;
      }

      .stat-label {
        color: #666;
        font-size: 0.9rem;
      }
    }

    .content-grid {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 2rem;

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }

    .recent-posts {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);

      .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;

        h2 {
          margin: 0;
          font-size: 1.25rem;
        }

        .view-all {
          color: #667eea;
          text-decoration: none;
          font-size: 0.9rem;

          &:hover {
            text-decoration: underline;
          }
        }
      }
    }

    .posts-list {
      .post-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1rem 0;
        border-bottom: 1px solid #f0f0f0;

        &:last-child {
          border-bottom: none;
        }

        h3 {
          margin: 0 0 0.25rem;
          font-size: 1rem;
          color: #1a1a2e;
        }

        .post-meta {
          font-size: 0.85rem;
          color: #888;

          .status {
            padding: 0.125rem 0.5rem;
            border-radius: 4px;
            font-size: 0.75rem;
            text-transform: uppercase;

            &.published {
              background: #d4edda;
              color: #155724;
            }

            &.draft {
              background: #fff3cd;
              color: #856404;
            }

            &.scheduled {
              background: #cce5ff;
              color: #004085;
            }
          }
        }

        .btn-edit {
          padding: 0.5rem 1rem;
          background: #f0f0f0;
          color: #333;
          text-decoration: none;
          border-radius: 6px;
          font-size: 0.85rem;

          &:hover {
            background: #667eea;
            color: white;
          }
        }
      }

      .empty {
        color: #888;
        text-align: center;
        padding: 2rem;
      }
    }

    .quick-actions {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      height: fit-content;

      h2 {
        margin: 0 0 1.5rem;
        font-size: 1.25rem;
      }

      .actions-list {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }

      .action-btn {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 1rem;
        background: #f8f9fa;
        border-radius: 8px;
        color: #333;
        text-decoration: none;
        transition: all 0.2s;

        .icon {
          font-size: 1.25rem;
        }

        &:hover {
          background: #667eea;
          color: white;
        }
      }
    }

    .loading {
      text-align: center;
      padding: 2rem;
      color: #666;
    }
  `,
})
export class DashboardComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly adminApi = inject(AdminApiService);

  readonly blogs = signal<BlogResponse[]>([]);
  readonly recentPosts = signal<PostResponse[]>([]);
  readonly totalPosts = signal(0);
  readonly publishedPosts = signal(0);
  readonly draftPosts = signal(0);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    const blogSlug = environment.defaultBlogSlug;

    if (this.authService.isSuperAdmin()) {
      this.adminApi.getBlogs().subscribe({
        next: (blogs) => this.blogs.set(blogs),
      });
    }

    this.adminApi.getPosts(blogSlug, 0, 5).subscribe({
      next: (response) => {
        this.recentPosts.set(response.content);
        this.totalPosts.set(response.totalElements);
        this.publishedPosts.set(
          response.content.filter((p) => p.status === 'PUBLISHED').length
        );
        this.draftPosts.set(
          response.content.filter((p) => p.status === 'DRAFT').length
        );
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      DRAFT: 'Rascunho',
      PUBLISHED: 'Publicado',
      SCHEDULED: 'Agendado',
      ARCHIVED: 'Arquivado',
    };
    return labels[status] || status;
  }
}
