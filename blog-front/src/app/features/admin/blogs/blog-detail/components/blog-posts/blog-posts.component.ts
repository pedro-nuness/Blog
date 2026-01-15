import { Component, input, output, ViewEncapsulation } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PostResponse } from '../../../../../../core/models';

interface Pagination {
  totalPages: number;
  totalElements: number;
  first: boolean;
  last: boolean;
}

@Component({
  selector: 'app-blog-posts',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="posts-tab">
      <div class="tab-header">
        <div>
          <h3>Posts</h3>
          <p>Gerencie os posts deste blog</p>
        </div>
        <div class="header-actions">
          <button class="btn-add" (click)="add.emit()">+ Novo Post</button>
        </div>
      </div>
      @if (loading()) {
        <div class="loading-small">
          <div class="spinner"></div>
        </div>
      } @else {
        <div class="posts-section">
          <table class="posts-table">
            <thead>
              <tr>
                <th>Título</th>
                <th>Autor</th>
                <th>Status</th>
                <th>Visualizações</th>
                <th>Publicado em</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (post of posts(); track post.id) {
                <tr [class.draft]="post.status === 'DRAFT'">
                  <td class="title-cell">
                    <a [routerLink]="['/admin/posts', slug(), post.slug, 'edit']" class="post-link">
                      <span class="post-title">{{ post.title }}</span>
                      @if (post.excerpt) {
                        <span class="post-excerpt">{{ post.excerpt | slice:0:60 }}{{ post.excerpt.length > 60 ? '...' : '' }}</span>
                      }
                    </a>
                  </td>
                  <td class="author-cell">{{ post.authorName }}</td>
                  <td class="status-cell">
                    <span class="status-badge" [class]="post.status.toLowerCase()">
                      {{ getStatusLabel(post.status) }}
                    </span>
                  </td>
                  <td class="views-cell">
                    <span class="views-count"><span class="material-symbols-outlined">visibility</span> {{ post.viewCount || 0 }}</span>
                  </td>
                  <td class="date-cell">
                    @if (post.publishedAt) {
                      {{ post.publishedAt | date:'dd/MM/yyyy' }}
                    } @else {
                      <span class="empty-value">-</span>
                    }
                  </td>
                  <td class="actions-cell">
                    <a [routerLink]="['/admin/posts', slug(), post.slug, 'edit']" class="btn-icon" title="Editar"><span class="material-symbols-outlined">edit</span></a>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-cell">
                    <div class="empty-state">
                      <span class="empty-icon material-symbols-outlined">edit_note</span>
                      <h4>Nenhum post cadastrado</h4>
                      <p>Crie seu primeiro post para este blog.</p>
                      <button class="btn-add-empty" (click)="add.emit()">+ Criar post</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (pagination() && pagination()!.totalPages > 1) {
          <div class="pagination">
            <button (click)="pageChange.emit(currentPage() - 1)" [disabled]="pagination()!.first">← Anterior</button>
            <span>Página {{ currentPage() + 1 }} de {{ pagination()!.totalPages }}</span>
            <button (click)="pageChange.emit(currentPage() + 1)" [disabled]="pagination()!.last">Próxima →</button>
          </div>
        }
      }
    </div>
  `
})
export class BlogPostsComponent {
  posts = input.required<PostResponse[]>();
  slug = input.required<string>();
  loading = input(false);
  pagination = input<Pagination | null>(null);
  currentPage = input(0);

  add = output<void>();
  pageChange = output<number>();

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'DRAFT': 'Rascunho',
      'PUBLISHED': 'Publicado',
      'SCHEDULED': 'Agendado',
      'ARCHIVED': 'Arquivado'
    };
    return labels[status] || status;
  }
}
