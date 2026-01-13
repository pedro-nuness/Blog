import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminApiService, AuthService } from '../../../../core/services';
import { BlogResponse } from '../../../../core/models';

@Component({
  selector: 'app-blog-list',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  template: `
    <div class="blogs-page">
      <header class="page-header">
        <div>
          <h1>Blogs</h1>
          <p>Gerencie os blogs da plataforma</p>
        </div>
        <a routerLink="/admin/blogs/new" class="btn-primary">
          ➕ Novo Blog
        </a>
      </header>

      @if (loading()) {
        <div class="loading">
          <div class="spinner"></div>
          <p>Carregando blogs...</p>
        </div>
      } @else {
        <div class="blogs-grid">
          @for (blog of blogs(); track blog.id) {
            <div class="blog-card">
              <div class="blog-header">
                <h2>{{ blog.name }}</h2>
                <span class="status-badge" [class]="blog.status.toLowerCase()">
                  {{ getStatusLabel(blog.status) }}
                </span>
              </div>
              
              <div class="blog-info">
                <p class="slug">
                  <span class="label">Slug:</span> 
                  <code>/{{ blog.slug }}</code>
                </p>
                <p class="url">
                  <span class="label">URL:</span> 
                  <a [href]="blog.baseUrl" target="_blank">{{ blog.baseUrl }}</a>
                </p>
                <p class="date">
                  <span class="label">Criado em:</span>
                  {{ blog.createdAt | date:'dd/MM/yyyy HH:mm' }}
                </p>
              </div>

              <div class="blog-actions">
                <a [routerLink]="['/admin/blogs', blog.slug, 'edit']" class="btn-edit">
                  ✏️ Editar
                </a>
                <button (click)="deleteBlog(blog)" class="btn-delete">
                  🗑️ Excluir
                </button>
              </div>
            </div>
          } @empty {
            <div class="empty-state">
              <p>Nenhum blog encontrado.</p>
              <a routerLink="/admin/blogs/new" class="btn-primary">Criar primeiro blog</a>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .blogs-page {
      padding: 2rem;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;

      h1 {
        margin: 0 0 0.25rem;
        font-size: 1.75rem;
        color: #1a1a2e;
      }

      p {
        margin: 0;
        color: #666;
      }
    }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.5rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 500;
    }

    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 4rem;

      .spinner {
        width: 48px;
        height: 48px;
        border: 4px solid #f3f3f3;
        border-top-color: #667eea;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    }

    .blogs-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: 1.5rem;
    }

    .blog-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);

      .blog-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 1rem;

        h2 {
          margin: 0;
          font-size: 1.25rem;
          color: #1a1a2e;
        }
      }

      .status-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 20px;
        font-size: 0.75rem;
        font-weight: 500;
        text-transform: uppercase;

        &.active {
          background: #d4edda;
          color: #155724;
        }

        &.inactive {
          background: #f5f5f5;
          color: #666;
        }

        &.suspended {
          background: #f8d7da;
          color: #721c24;
        }
      }

      .blog-info {
        margin-bottom: 1rem;

        p {
          margin: 0 0 0.5rem;
          font-size: 0.9rem;

          .label {
            color: #666;
          }

          code {
            background: #f8f9fa;
            padding: 0.2rem 0.4rem;
            border-radius: 4px;
          }

          a {
            color: #667eea;
          }
        }
      }

      .blog-actions {
        display: flex;
        gap: 0.75rem;
        padding-top: 1rem;
        border-top: 1px solid #f0f0f0;

        .btn-edit, .btn-delete {
          flex: 1;
          padding: 0.625rem;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.9rem;
          text-align: center;
          text-decoration: none;
          border: none;
        }

        .btn-edit {
          background: #e3f2fd;
          color: #1565c0;
        }

        .btn-delete {
          background: #ffebee;
          color: #c62828;
        }
      }
    }

    .empty-state {
      grid-column: 1 / -1;
      text-align: center;
      padding: 3rem;
      background: white;
      border-radius: 12px;

      p {
        color: #666;
        margin-bottom: 1rem;
      }
    }
  `,
})
export class BlogListComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  readonly authService = inject(AuthService);

  readonly blogs = signal<BlogResponse[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.loadBlogs();
  }

  loadBlogs(): void {
    this.adminApi.getBlogs().subscribe({
      next: (blogs) => {
        this.blogs.set(blogs);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      ACTIVE: 'Ativo',
      INACTIVE: 'Inativo',
      SUSPENDED: 'Suspenso',
    };
    return labels[status] || status;
  }

  deleteBlog(blog: BlogResponse): void {
    if (confirm(`Excluir o blog "${blog.name}"? Esta ação não pode ser desfeita.`)) {
      this.adminApi.deleteBlog(blog.slug).subscribe({
        next: () => this.loadBlogs(),
      });
    }
  }
}
