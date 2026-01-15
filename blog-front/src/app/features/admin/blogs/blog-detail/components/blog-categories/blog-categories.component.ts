import { Component, input, output, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CategoryResponse } from '../../../../../../core/models';
import { environment } from '../../../../../../../environments/environment';

@Component({
  selector: 'app-blog-categories',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="categories-tab">
      <div class="tab-header">
        <div>
          <h3>Categorias</h3>
          <p>Gerencie as categorias de posts e produtos deste blog</p>
        </div>
        <div class="header-actions">
          <button class="btn-add" (click)="add.emit()">+ Nova Categoria</button>
        </div>
      </div>
      @if (loading()) {
        <div class="loading-small">
          <div class="spinner"></div>
        </div>
      } @else {
        <div class="categories-section">
          <table class="categories-table">
            <thead>
              <tr>
                <th>Categoria</th>
                <th>Para Posts</th>
                <th>Para Produtos</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (category of categories(); track category.id) {
                <tr [class.inactive]="!category.active">
                  <td class="category-cell">
                    <div class="category-info">
                      @if (category.imageUrl) {
                        <img [src]="getImageUrl(category)" [alt]="category.name" class="category-image" />
                      } @else if (category.icon) {
                        <span class="category-icon material-symbols-outlined" [style.color]="category.color || '#667eea'">{{ category.icon }}</span>
                      } @else {
                        <span class="category-icon material-symbols-outlined" [style.color]="category.color || '#667eea'">category</span>
                      }
                      <div class="category-details">
                        <span class="category-name">{{ category.name }}</span>
                        @if (category.description) {
                          <span class="category-desc">{{ category.description | slice:0:50 }}{{ category.description.length > 50 ? '...' : '' }}</span>
                        }
                      </div>
                    </div>
                  </td>
                  <td class="type-cell">
                    <span class="type-badge" [class.active]="category.forPosts">
                      {{ category.forPosts ? 'Sim' : 'Não' }}
                    </span>
                  </td>
                  <td class="type-cell">
                    <span class="type-badge" [class.active]="category.forProducts">
                      {{ category.forProducts ? 'Sim' : 'Não' }}
                    </span>
                  </td>
                  <td class="status-cell">
                    <span class="status-badge" [class.active]="category.active" [class.inactive]="!category.active">
                      {{ category.active ? 'Ativa' : 'Inativa' }}
                    </span>
                  </td>
                  <td class="actions-cell">
                    <button class="btn-icon" title="Editar" (click)="edit.emit(category)">
                      <span class="material-symbols-outlined">edit</span>
                    </button>
                    <button class="btn-icon btn-delete" title="Excluir" (click)="delete.emit(category)">
                      <span class="material-symbols-outlined">delete</span>
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="empty-cell">
                    <div class="empty-state">
                      <span class="empty-icon material-symbols-outlined">category</span>
                      <h4>Nenhuma categoria cadastrada</h4>
                      <p>Crie sua primeira categoria para organizar posts e produtos.</p>
                      <button class="btn-add-empty" (click)="add.emit()">+ Criar categoria</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: [`
    .categories-tab {
      .tab-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 1.5rem;

        h3 {
          margin: 0 0 0.25rem;
          font-size: 1.25rem;
        }

        p {
          margin: 0;
          color: var(--text-secondary, #6b7280);
          font-size: 0.875rem;
        }
      }

      .categories-table {
        width: 100%;
        border-collapse: collapse;
        background: var(--card-bg, #fff);
        border-radius: 0.5rem;
        overflow: hidden;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

        thead {
          background: var(--table-header-bg, #f9fafb);
        }

        th {
          padding: 0.75rem 1rem;
          text-align: left;
          font-weight: 600;
          font-size: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: var(--text-secondary, #6b7280);
          border-bottom: 1px solid var(--border-color, #e5e7eb);
        }

        td {
          padding: 0.75rem 1rem;
          border-bottom: 1px solid var(--border-color, #e5e7eb);
          vertical-align: middle;
        }

        tbody tr:hover {
          background: var(--hover-bg, #f9fafb);
        }

        tbody tr.inactive {
          opacity: 0.6;
        }
      }

      .category-cell {
        .category-info {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .category-image {
          width: 40px;
          height: 40px;
          object-fit: cover;
          border-radius: 0.375rem;
        }

        .category-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          background: var(--icon-bg, #f3f4f6);
          border-radius: 0.375rem;
          font-size: 1.25rem;
        }

        .category-details {
          display: flex;
          flex-direction: column;
          gap: 0.125rem;
        }

        .category-name {
          font-weight: 500;
          color: var(--text-primary, #111827);
        }

        .category-desc {
          font-size: 0.75rem;
          color: var(--text-secondary, #6b7280);
        }
      }

      .type-cell {
        .type-badge {
          display: inline-flex;
          padding: 0.25rem 0.5rem;
          font-size: 0.75rem;
          font-weight: 500;
          border-radius: 0.25rem;
          background: var(--badge-inactive-bg, #f3f4f6);
          color: var(--badge-inactive-color, #6b7280);

          &.active {
            background: var(--badge-success-bg, #d1fae5);
            color: var(--badge-success-color, #065f46);
          }
        }
      }

      .status-cell {
        .status-badge {
          display: inline-flex;
          padding: 0.25rem 0.75rem;
          font-size: 0.75rem;
          font-weight: 500;
          border-radius: 9999px;

          &.active {
            background: var(--badge-success-bg, #d1fae5);
            color: var(--badge-success-color, #065f46);
          }

          &.inactive {
            background: var(--badge-inactive-bg, #f3f4f6);
            color: var(--badge-inactive-color, #6b7280);
          }
        }
      }

      .actions-cell {
        text-align: right;
        white-space: nowrap;

        .btn-icon {
          padding: 0.375rem;
          background: transparent;
          border: none;
          cursor: pointer;
          border-radius: 0.375rem;
          color: var(--text-secondary, #6b7280);
          transition: all 0.15s;

          &:hover {
            background: var(--hover-bg, #f3f4f6);
            color: var(--text-primary, #111827);
          }

          &.btn-delete:hover {
            color: #dc2626;
          }

          .material-symbols-outlined {
            font-size: 1.25rem;
          }
        }
      }

      .empty-cell {
        .empty-state {
          padding: 3rem;
          text-align: center;

          .empty-icon {
            font-size: 3rem;
            color: var(--text-tertiary, #9ca3af);
            margin-bottom: 1rem;
          }

          h4 {
            margin: 0 0 0.5rem;
            font-weight: 600;
          }

          p {
            margin: 0 0 1rem;
            color: var(--text-secondary, #6b7280);
          }

          .btn-add-empty {
            padding: 0.5rem 1rem;
            background: var(--primary-color, #667eea);
            color: white;
            border: none;
            border-radius: 0.375rem;
            cursor: pointer;
            font-weight: 500;
            transition: background 0.15s;

            &:hover {
              background: var(--primary-hover, #5a67d8);
            }
          }
        }
      }
    }
  `]
})
export class BlogCategoriesComponent {
  categories = input.required<CategoryResponse[]>();
  loading = input(false);

  add = output<void>();
  edit = output<CategoryResponse>();
  delete = output<CategoryResponse>();

  getImageUrl(category: CategoryResponse): string {
    if (category.imageId) {
      return `${environment.apiUrl}/api/v1/files/${category.imageId}/download`;
    }
    return category.imageUrl || '';
  }
}
