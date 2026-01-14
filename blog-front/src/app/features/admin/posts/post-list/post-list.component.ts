import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminApiService, AuthService } from '../../../../core/services';
import { PostResponse, PageResponse, BlogResponse } from '../../../../core/models';

@Component({
  selector: 'app-post-list',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe, FormsModule],
  template: `
    <div class="posts-page">
      <header class="page-header">
        <div>
          <h1>Posts</h1>
          <p>Gerencie os posts do seu blog</p>
        </div>
        @if (selectedBlog()) {
          <a [routerLink]="['/admin/posts', selectedBlog()!.slug, 'new']" class="btn-primary">
            <span class="material-symbols-outlined">add</span> Novo Post
          </a>
        }
      </header>

      <!-- Seletor de Blog -->
      <div class="blog-selector-card">
        <label for="blogSelect">Selecione o Blog:</label>
        @if (loadingBlogs()) {
          <div class="loading-inline">Carregando blogs...</div>
        } @else {
          <select 
            id="blogSelect" 
            [ngModel]="selectedBlogSlug()"
            (ngModelChange)="onBlogChange($event)"
            class="blog-select"
          >
            <option value="">-- Selecione um blog --</option>
            @for (blog of blogs(); track blog.id) {
              <option [value]="blog.slug">{{ blog.name }}</option>
            }
          </select>
        }
      </div>

      @if (!selectedBlog()) {
        <div class="empty-blog-state">
          <span class="icon material-symbols-outlined">list_alt</span>
          <h2>Selecione um Blog</h2>
          <p>Escolha um blog acima para gerenciar seus posts.</p>
        </div>
      } @else if (loading()) {
        <div class="loading">
          <div class="spinner"></div>
          <p>Carregando posts...</p>
        </div>
      } @else {
        <div class="selected-blog-info">
          <span class="blog-name"><span class="material-symbols-outlined">edit_note</span> {{ selectedBlog()!.name }}</span>
          <span class="blog-url">{{ selectedBlog()!.baseUrl }}</span>
        </div>

        <div class="posts-table-container">
          <table class="posts-table">
            <thead>
              <tr>
                <th>Título</th>
                <th>Status</th>
                <th>Autor</th>
                <th>Data</th>
                <th>Views</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (post of posts(); track post.id) {
                <tr>
                  <td class="title-cell">
                    <span class="post-title">{{ post.title }}</span>
                    <span class="post-slug">/{{ post.slug }}</span>
                  </td>
                  <td>
                    <span class="status-badge" [class]="post.status.toLowerCase()">
                      {{ getStatusLabel(post.status) }}
                    </span>
                  </td>
                  <td>{{ post.authorName }}</td>
                  <td>{{ post.publishedAt || post.createdAt | date:'dd/MM/yy HH:mm' }}</td>
                  <td>{{ post.viewCount || 0 }}</td>
                  <td class="actions-cell">
                    <a [routerLink]="['/admin/posts', post.blogSlug, post.slug, 'edit']" 
                       class="btn-action btn-edit" title="Editar">
                      <span class="material-symbols-outlined">edit</span>
                    </a>
                    @if (post.status === 'DRAFT') {
                      <button (click)="publishPost(post)" class="btn-action btn-publish" title="Publicar">
                        <span class="material-symbols-outlined">rocket_launch</span>
                      </button>
                    }
                    <button (click)="deletePost(post)" class="btn-action btn-delete" title="Excluir">
                      <span class="material-symbols-outlined">delete</span>
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-state">
                    <p>Nenhum post encontrado neste blog.</p>
                    <a [routerLink]="['/admin/posts', selectedBlog()!.slug, 'new']" class="btn-primary">
                      Criar primeiro post
                    </a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (pagination() && pagination()!.totalPages > 1) {
          <nav class="pagination">
            <button 
              [disabled]="pagination()!.first" 
              (click)="loadPosts(currentPage() - 1)">
              ← Anterior
            </button>
            <span>Página {{ currentPage() + 1 }} de {{ pagination()!.totalPages || 1 }}</span>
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
    .posts-page {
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

    .blog-selector-card {
      background: white;
      padding: 1.5rem;
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      margin-bottom: 2rem;
      display: flex;
      align-items: center;
      gap: 1rem;

      label {
        font-weight: 500;
        color: #333;
        white-space: nowrap;
      }

      .blog-select {
        flex: 1;
        max-width: 400px;
        padding: 0.75rem 1rem;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        font-size: 1rem;
        background: white;
        cursor: pointer;

        &:focus {
          outline: none;
          border-color: #667eea;
        }
      }

      .loading-inline {
        color: #666;
        font-style: italic;
      }
    }

    .empty-blog-state {
      background: white;
      border-radius: 12px;
      padding: 4rem 2rem;
      text-align: center;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);

      .icon {
        font-size: 4rem;
        display: block;
        margin-bottom: 1rem;
      }

      h2 {
        margin: 0 0 0.5rem;
        color: #1a1a2e;
      }

      p {
        color: #666;
        margin: 0;
      }
    }

    .selected-blog-info {
      background: linear-gradient(135deg, #667eea15 0%, #764ba215 100%);
      border: 1px solid #667eea30;
      border-radius: 8px;
      padding: 1rem 1.5rem;
      margin-bottom: 1.5rem;
      display: flex;
      align-items: center;
      gap: 1rem;

      .blog-name {
        font-weight: 600;
        color: #1a1a2e;
      }

      .blog-url {
        color: #666;
        font-size: 0.9rem;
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
      transition: opacity 0.2s;

      &:hover {
        opacity: 0.9;
      }
    }

    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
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

    .posts-table-container {
      background: white;
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      overflow: hidden;
    }

    .posts-table {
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
        color: #666;
        font-size: 0.85rem;
        text-transform: uppercase;
      }

      tbody tr:hover {
        background: #fafafa;
      }
    }

    .title-cell {
      .post-title {
        display: block;
        font-weight: 500;
        color: #1a1a2e;
      }

      .post-slug {
        font-size: 0.8rem;
        color: #888;
      }
    }

    .status-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 500;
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

      &.archived {
        background: #f5f5f5;
        color: #666;
      }
    }

    .actions-cell {
      display: flex;
      gap: 0.5rem;
    }

    .btn-action {
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      text-decoration: none;
      font-size: 1rem;
      transition: opacity 0.2s;

      &:hover {
        opacity: 0.8;
      }

      &.btn-edit {
        background: #e3f2fd;
      }

      &.btn-publish {
        background: #e8f5e9;
      }

      &.btn-delete {
        background: #ffebee;
      }
    }

    .empty-state {
      text-align: center;
      padding: 3rem !important;

      p {
        margin: 0 0 1rem;
        color: #666;
      }
    }

    .pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 1rem;
      margin-top: 1.5rem;

      button {
        padding: 0.5rem 1rem;
        border: 1px solid #e0e0e0;
        background: white;
        border-radius: 6px;
        cursor: pointer;

        &:hover:not(:disabled) {
          background: #667eea;
          color: white;
          border-color: #667eea;
        }

        &:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      }
    }
  `,
})
export class PostListComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly blogs = signal<BlogResponse[]>([]);
  readonly selectedBlog = signal<BlogResponse | null>(null);
  readonly selectedBlogSlug = signal<string>('');
  readonly posts = signal<PostResponse[]>([]);
  readonly pagination = signal<PageResponse<PostResponse> | null>(null);
  readonly currentPage = signal(0);
  readonly loading = signal(false);
  readonly loadingBlogs = signal(true);

  ngOnInit(): void {
    this.loadBlogs();
  }

  loadBlogs(): void {
    this.loadingBlogs.set(true);
    
    // Se for Super Admin, carrega todos os blogs
    // Caso contrário, carrega apenas os blogs atribuídos ao usuário
    this.adminApi.getBlogs().subscribe({
      next: (blogs) => {
        this.blogs.set(blogs);
        this.loadingBlogs.set(false);
        
        // Verifica se há um blog no query param (retornando de criar/editar post)
        const blogSlugFromQuery = this.route.snapshot.queryParams['blog'];
        if (blogSlugFromQuery && blogs.find(b => b.slug === blogSlugFromQuery)) {
          this.onBlogChange(blogSlugFromQuery);
        }
        // Se só tem um blog, seleciona automaticamente
        else if (blogs.length === 1) {
          this.onBlogChange(blogs[0].slug);
        }
      },
      error: () => {
        this.loadingBlogs.set(false);
      },
    });
  }

  onBlogChange(slug: string): void {
    this.selectedBlogSlug.set(slug);
    
    if (slug) {
      const blog = this.blogs().find(b => b.slug === slug);
      this.selectedBlog.set(blog || null);
      this.loadPosts();
    } else {
      this.selectedBlog.set(null);
      this.posts.set([]);
      this.pagination.set(null);
    }
  }

  loadPosts(page = 0): void {
    const blog = this.selectedBlog();
    if (!blog) return;

    this.loading.set(true);
    this.currentPage.set(page);

    this.adminApi.getPosts(blog.slug, page, 10).subscribe({
      next: (response) => {
        this.posts.set(response.content);
        this.pagination.set(response);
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

  publishPost(post: PostResponse): void {
    if (confirm(`Publicar o post "${post.title}"?`)) {
      this.adminApi.publishPost(post.blogSlug, post.slug).subscribe({
        next: () => this.loadPosts(this.currentPage()),
      });
    }
  }

  deletePost(post: PostResponse): void {
    if (confirm(`Excluir o post "${post.title}"? Esta ação não pode ser desfeita.`)) {
      this.adminApi.deletePost(post.blogSlug, post.slug).subscribe({
        next: () => this.loadPosts(this.currentPage()),
      });
    }
  }
}
