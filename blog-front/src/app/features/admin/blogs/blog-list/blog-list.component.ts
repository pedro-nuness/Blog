import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '../../../../core/services';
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
        <a routerLink="/admin/blogs/new" class="btn-add">
          + Novo Blog
        </a>
      </header>

      <section class="blogs-section">
        @if (loading()) {
          <div class="loading">
            <div class="spinner"></div>
            <p>Carregando blogs...</p>
          </div>
        } @else {
          <table class="blogs-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Slug</th>
                <th>URL</th>
                <th>Status</th>
                <th>Criado em</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (blog of blogs(); track blog.id) {
                <tr>
                  <td class="name-cell">
                    <a [routerLink]="['/admin/blogs', blog.slug]" class="blog-name">
                      {{ blog.name }}
                    </a>
                  </td>
                  <td>
                    <code class="slug">/{{ blog.slug }}</code>
                  </td>
                  <td>
                    <a [href]="blog.baseUrl" target="_blank" class="url-link">
                      {{ blog.baseUrl }}
                    </a>
                  </td>
                  <td>
                    <span class="status-badge" [class]="blog.status.toLowerCase()">
                      {{ getStatusLabel(blog.status) }}
                    </span>
                  </td>
                  <td class="date-cell">
                    {{ blog.createdAt | date:'dd/MM/yyyy' }}
                  </td>
                  <td class="actions-cell">
                    <a [routerLink]="['/admin/blogs', blog.slug]" class="btn-icon" title="Configurar">
                      <span class="material-symbols-outlined">settings</span>
                    </a>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-cell">
                    <div class="empty-state">
                      <span class="empty-icon material-symbols-outlined">edit_note</span>
                      <p>Nenhum blog encontrado</p>
                      <a routerLink="/admin/blogs/new" class="btn-add-small">+ Criar primeiro blog</a>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </section>
    </div>
  `,
  styles: `
    .blogs-page {
      padding: 2rem;
      max-width: 1200px;
      margin: 0 auto;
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

    .btn-add {
      padding: 0.75rem 1.5rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      text-decoration: none;
      border-radius: 8px;
      font-weight: 500;
      transition: opacity 0.2s;

      &:hover {
        opacity: 0.9;
      }
    }

    .blogs-section {
      background: white;
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      overflow: hidden;
    }

    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 4rem;
      color: #666;

      .spinner {
        width: 40px;
        height: 40px;
        border: 3px solid #f0f0f0;
        border-top-color: #667eea;
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin-bottom: 1rem;
      }

      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    }

    .blogs-table {
      width: 100%;
      border-collapse: collapse;

      th, td {
        padding: 1rem;
        text-align: left;
        border-bottom: 1px solid #f0f0f0;
      }

      th {
        background: #f8f9fa;
        font-weight: 600;
        font-size: 0.85rem;
        color: #666;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      tbody tr {
        transition: background 0.2s;

        &:hover {
          background: #fafafa;
        }

        &:last-child td {
          border-bottom: none;
        }
      }
    }

    .name-cell {
      .blog-name {
        font-weight: 600;
        color: #1a1a2e;
        text-decoration: none;
        transition: color 0.2s;

        &:hover {
          color: #667eea;
        }
      }
    }

    .slug {
      background: #f0f0f0;
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.85rem;
      color: #555;
    }

    .url-link {
      color: #667eea;
      text-decoration: none;
      font-size: 0.9rem;

      &:hover {
        text-decoration: underline;
      }
    }

    .status-badge {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 600;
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

    .date-cell {
      color: #888;
      font-size: 0.9rem;
    }

    .actions-cell {
      text-align: right;
    }

    .btn-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: 8px;
      text-decoration: none;
      transition: background 0.2s;

      &:hover {
        background: #f0f0f0;
      }
    }

    .empty-cell {
      padding: 3rem !important;
    }

    .empty-state {
      text-align: center;

      .empty-icon {
        font-size: 2.5rem;
        display: block;
        margin-bottom: 0.75rem;
      }

      p {
        margin: 0 0 1rem;
        color: #666;
      }

      .btn-add-small {
        display: inline-block;
        padding: 0.5rem 1rem;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        text-decoration: none;
        border-radius: 6px;
        font-size: 0.9rem;
      }
    }
  `,
})
export class BlogListComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);

  readonly blogs = signal<BlogResponse[]>([]);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.loadBlogs();
  }

  loadBlogs(): void {
    this.loading.set(true);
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
}
