import { Component, input, output, ViewEncapsulation } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ContactMessageResponse } from '../../../../../../core/models';

interface Pagination {
  totalPages: number;
  totalElements: number;
  first: boolean;
  last: boolean;
}

@Component({
  selector: 'app-blog-contacts',
  standalone: true,
  imports: [CommonModule, DatePipe],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="contacts-tab">
      <div class="tab-header">
        <div>
          <h3>Mensagens de Contato</h3>
          <p>Visualize as mensagens recebidas através do formulário de contato</p>
        </div>
        <div class="header-actions">
          <select class="filter-select" (change)="onFilterChange($event)">
            <option value="">Todos os status</option>
            <option value="PENDING">Pendentes</option>
            <option value="RESPONDED">Respondidos</option>
          </select>
        </div>
      </div>
      @if (loading()) {
        <div class="loading-small">
          <div class="spinner"></div>
        </div>
      } @else {
        <div class="contacts-section">
          <table class="contacts-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Email</th>
                <th>Assunto</th>
                <th>Status</th>
                <th>Data</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (contact of contacts(); track contact.id) {
                <tr [class.pending]="contact.status === 'PENDING'">
                  <td class="name-cell">{{ contact.name }}</td>
                  <td class="email-cell">
                    <a [href]="'mailto:' + contact.email" class="email-link">{{ contact.email }}</a>
                  </td>
                  <td class="subject-cell">{{ contact.subject }}</td>
                  <td class="status-cell">
                    <span class="status-badge" [class]="contact.status.toLowerCase()">
                      {{ getStatusLabel(contact.status) }}
                    </span>
                  </td>
                  <td class="date-cell">
                    {{ contact.createdAt | date:'dd/MM/yyyy HH:mm' }}
                  </td>
                  <td class="actions-cell">
                    <button class="btn-icon" title="Ver detalhes" (click)="view.emit(contact)">
                      <span class="material-symbols-outlined">visibility</span>
                    </button>
                    <button class="btn-icon delete" title="Excluir" (click)="delete.emit(contact)">
                      <span class="material-symbols-outlined">delete</span>
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-cell">
                    <div class="empty-state">
                      <span class="empty-icon material-symbols-outlined">mail</span>
                      <h4>Nenhuma mensagem recebida</h4>
                      <p>As mensagens enviadas pelo formulário de contato aparecerão aqui.</p>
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
  `,
  styles: `
    .contacts-tab {
      .tab-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 1.5rem;
        
        h3 {
          margin: 0 0 0.25rem 0;
          font-size: 1.25rem;
        }
        
        p {
          margin: 0;
          color: var(--text-secondary);
          font-size: 0.875rem;
        }
        
        .header-actions {
          display: flex;
          gap: 0.5rem;
        }
        
        .filter-select {
          padding: 0.5rem 1rem;
          border: 1px solid var(--border-color);
          border-radius: 6px;
          background: var(--surface-color);
          font-size: 0.875rem;
          cursor: pointer;
        }
      }
      
      .contacts-table {
        width: 100%;
        border-collapse: collapse;
        background: var(--surface-color);
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        
        th, td {
          padding: 1rem;
          text-align: left;
          border-bottom: 1px solid var(--border-color);
        }
        
        th {
          background: var(--background-color);
          font-weight: 600;
          font-size: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-secondary);
        }
        
        tr.pending {
          background: rgba(255, 193, 7, 0.05);
        }
        
        .name-cell {
          font-weight: 500;
        }
        
        .email-cell {
          .email-link {
            color: var(--primary-color);
            text-decoration: none;
            
            &:hover {
              text-decoration: underline;
            }
          }
        }
        
        .subject-cell {
          max-width: 200px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        
        .status-badge {
          display: inline-block;
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          
          &.pending {
            background: #fff3cd;
            color: #856404;
          }
          
          &.responded {
            background: #d4edda;
            color: #155724;
          }
        }
        
        .date-cell {
          font-size: 0.875rem;
          color: var(--text-secondary);
        }
        
        .actions-cell {
          text-align: right;
          
          .btn-icon {
            background: none;
            border: none;
            padding: 0.5rem;
            cursor: pointer;
            color: var(--text-secondary);
            border-radius: 4px;
            transition: all 0.2s;
            
            &:hover {
              background: var(--background-color);
              color: var(--primary-color);
            }
            
            &.delete:hover {
              color: var(--error-color);
            }
            
            .material-symbols-outlined {
              font-size: 1.25rem;
            }
          }
        }
        
        .empty-cell {
          padding: 3rem;
        }
        
        .empty-state {
          text-align: center;
          
          .empty-icon {
            font-size: 3rem;
            color: var(--text-muted);
            margin-bottom: 1rem;
          }
          
          h4 {
            margin: 0 0 0.5rem 0;
            font-size: 1.125rem;
          }
          
          p {
            margin: 0;
            color: var(--text-secondary);
          }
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
          border: 1px solid var(--border-color);
          border-radius: 6px;
          background: var(--surface-color);
          cursor: pointer;
          transition: all 0.2s;
          
          &:hover:not(:disabled) {
            background: var(--primary-color);
            color: white;
            border-color: var(--primary-color);
          }
          
          &:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }
        }
        
        span {
          font-size: 0.875rem;
          color: var(--text-secondary);
        }
      }
      
      .loading-small {
        display: flex;
        justify-content: center;
        padding: 3rem;
        
        .spinner {
          width: 2rem;
          height: 2rem;
          border: 3px solid var(--border-color);
          border-top-color: var(--primary-color);
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
      }
    }
    
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `
})
export class BlogContactsComponent {
  contacts = input.required<ContactMessageResponse[]>();
  loading = input(false);
  pagination = input<Pagination | null>(null);
  currentPage = input(0);

  view = output<ContactMessageResponse>();
  delete = output<ContactMessageResponse>();
  pageChange = output<number>();
  filterChange = output<string>();

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'PENDING': 'Pendente',
      'RESPONDED': 'Respondido'
    };
    return labels[status] || status;
  }

  onFilterChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.filterChange.emit(select.value);
  }
}
