import { Component, input, output, ViewEncapsulation, effect } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ContactMessageResponse } from '../../../../../../core/models';

@Component({
  selector: 'app-contact-detail-modal',
  standalone: true,
  imports: [CommonModule, DatePipe, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="modal-overlay" (click)="close.emit()">
      <div class="modal" (click)="$event.stopPropagation()">
        <header class="modal-header">
          <h2>Detalhes da Mensagem</h2>
          <button class="btn-close" (click)="close.emit()">
            <span class="material-symbols-outlined">close</span>
          </button>
        </header>
        
        <div class="modal-body">
          @if (contact()) {
            <div class="contact-info">
              <div class="info-row">
                <label>Nome:</label>
                <span>{{ contact()!.name }}</span>
              </div>
              <div class="info-row">
                <label>Email:</label>
                <a [href]="'mailto:' + contact()!.email">{{ contact()!.email }}</a>
              </div>
              <div class="info-row">
                <label>Assunto:</label>
                <span>{{ contact()!.subject }}</span>
              </div>
              <div class="info-row">
                <label>Data:</label>
                <span>{{ contact()!.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
              </div>
              <div class="info-row">
                <label>Status:</label>
                <span class="status-badge" [class]="contact()!.status.toLowerCase()">
                  {{ getStatusLabel(contact()!.status) }}
                </span>
              </div>
              @if (contact()!.ipAddress) {
                <div class="info-row">
                  <label>IP:</label>
                  <span class="muted">{{ contact()!.ipAddress }}</span>
                </div>
              }
            </div>
            
            <div class="message-section">
              <label>Mensagem:</label>
              <div class="message-content">{{ contact()!.message }}</div>
            </div>
            
            <div class="notes-section">
              <label>Notas do Administrador:</label>
              <textarea 
                [(ngModel)]="adminNotes" 
                placeholder="Adicione notas sobre esta mensagem..."
                rows="3"
              ></textarea>
            </div>
          }
        </div>
        
        <footer class="modal-footer">
          <button class="btn-secondary" (click)="close.emit()">Fechar</button>
          <div class="footer-actions">
            @if (contact()?.status === 'PENDING') {
              <button class="btn-success" (click)="markResponded()" [disabled]="saving()">
                @if (saving()) {
                  <span class="spinner-small"></span>
                } @else {
                  <span class="material-symbols-outlined">check</span>
                }
                Marcar como Respondido
              </button>
            }
            <button class="btn-primary" (click)="saveNotes()" [disabled]="saving()">
              @if (saving()) {
                <span class="spinner-small"></span>
              }
              Salvar Notas
            </button>
          </div>
        </footer>
      </div>
    </div>
  `,
  styles: `
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }
    
    .modal {
      background: var(--surface-color);
      border-radius: 12px;
      width: 100%;
      max-width: 600px;
      max-height: 90vh;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }
    
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid var(--border-color);
      
      h2 {
        margin: 0;
        font-size: 1.25rem;
      }
      
      .btn-close {
        background: none;
        border: none;
        padding: 0.5rem;
        cursor: pointer;
        color: var(--text-secondary);
        border-radius: 6px;
        transition: all 0.2s;
        
        &:hover {
          background: var(--background-color);
          color: var(--text-color);
        }
      }
    }
    
    .modal-body {
      padding: 1.5rem;
      overflow-y: auto;
      flex: 1;
      
      .contact-info {
        display: grid;
        gap: 0.75rem;
        margin-bottom: 1.5rem;
        
        .info-row {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          
          label {
            font-weight: 600;
            color: var(--text-secondary);
            min-width: 80px;
            font-size: 0.875rem;
          }
          
          span, a {
            color: var(--text-color);
          }
          
          a {
            color: var(--primary-color);
            text-decoration: none;
            
            &:hover {
              text-decoration: underline;
            }
          }
          
          .muted {
            color: var(--text-muted);
            font-family: monospace;
            font-size: 0.875rem;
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
        }
      }
      
      .message-section {
        margin-bottom: 1.5rem;
        
        label {
          display: block;
          font-weight: 600;
          color: var(--text-secondary);
          margin-bottom: 0.5rem;
          font-size: 0.875rem;
        }
        
        .message-content {
          background: var(--background-color);
          padding: 1rem;
          border-radius: 8px;
          white-space: pre-wrap;
          line-height: 1.6;
          font-size: 0.95rem;
        }
      }
      
      .notes-section {
        label {
          display: block;
          font-weight: 600;
          color: var(--text-secondary);
          margin-bottom: 0.5rem;
          font-size: 0.875rem;
        }
        
        textarea {
          width: 100%;
          padding: 0.75rem;
          border: 1px solid var(--border-color);
          border-radius: 8px;
          font-family: inherit;
          font-size: 0.95rem;
          resize: vertical;
          
          &:focus {
            outline: none;
            border-color: var(--primary-color);
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
          }
        }
      }
    }
    
    .modal-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.5rem;
      border-top: 1px solid var(--border-color);
      background: var(--background-color);
      
      .footer-actions {
        display: flex;
        gap: 0.5rem;
      }
      
      button {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.625rem 1.25rem;
        border: none;
        border-radius: 8px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
        
        .material-symbols-outlined {
          font-size: 1.125rem;
        }
        
        &:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
      }
      
      .btn-secondary {
        background: var(--surface-color);
        border: 1px solid var(--border-color);
        color: var(--text-color);
        
        &:hover:not(:disabled) {
          background: var(--border-color);
        }
      }
      
      .btn-primary {
        background: var(--primary-color);
        color: white;
        
        &:hover:not(:disabled) {
          filter: brightness(1.1);
        }
      }
      
      .btn-success {
        background: #28a745;
        color: white;
        
        &:hover:not(:disabled) {
          background: #218838;
        }
      }
      
      .spinner-small {
        width: 1rem;
        height: 1rem;
        border: 2px solid rgba(255, 255, 255, 0.3);
        border-top-color: white;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }
    }
    
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `
})
export class ContactDetailModalComponent {
  contact = input.required<ContactMessageResponse | null>();
  saving = input(false);

  close = output<void>();
  save = output<{ status?: string; adminNotes?: string }>();

  adminNotes = '';

  constructor() {
    // Use effect to sync adminNotes when contact changes
    effect(() => {
      const c = this.contact();
      this.adminNotes = c?.adminNotes || '';
    });
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'PENDING': 'Pendente',
      'RESPONDED': 'Respondido'
    };
    return labels[status] || status;
  }

  markResponded(): void {
    this.save.emit({ status: 'RESPONDED', adminNotes: this.adminNotes });
  }

  saveNotes(): void {
    this.save.emit({ adminNotes: this.adminNotes });
  }
}
