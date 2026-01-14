import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { AdminApiService } from '../../../core';
import { VariableResponse, VariableRequest } from '../../../core';

type VariableType = 'text' | 'color' | 'number' | 'url';

@Component({
  selector: 'app-variable-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  template: `
    <div class="variables-page">
      <header class="page-header">
        <div>
          <h1>Variáveis</h1>
          <p>Configure variáveis globais do tema</p>
        </div>
        <button class="btn-add" (click)="openModal()">
          + Nova Variável
        </button>
      </header>

      <section class="variables-section">
        @if (loading()) {
          <div class="loading">
            <div class="spinner"></div>
            <p>Carregando variáveis...</p>
          </div>
        } @else {
          <div class="variables-grid">
            @for (variable of variables(); track variable.id) {
              <div class="variable-card" [class.system-variable]="variable.isSystem">
                <div class="variable-header">
                  <div class="variable-key-wrapper">
                    @if (variable.isSystem) {
                      <span class="system-badge" title="Variável do sistema"><span class="material-symbols-outlined">lock</span></span>
                    }
                    <code class="variable-key">{{ variable.key }}</code>
                  </div>
                  <div class="variable-actions">
                    <button (click)="openModal(variable)" class="btn-icon" title="Editar"><span class="material-symbols-outlined">edit</span></button>
                    @if (!variable.isSystem) {
                      <button (click)="deleteVariable(variable)" class="btn-icon btn-delete" title="Excluir"><span class="material-symbols-outlined">delete</span></button>
                    }
                  </div>
                </div>
                <div class="variable-value">
                  @if (isColor(variable.value)) {
                    <span class="color-preview" [style.background-color]="variable.value"></span>
                  }
                  <span class="value-text">{{ variable.value }}</span>
                </div>
                @if (variable.description) {
                  <p class="variable-description">{{ variable.description }}</p>
                }
              </div>
            } @empty {
              <div class="empty-state">
                <span class="empty-icon material-symbols-outlined">palette</span>
                <h3>Nenhuma variável configurada</h3>
                <p>Crie variáveis para personalizar o tema do blog</p>
                <button class="btn-add-empty" (click)="openModal()">+ Criar primeira variável</button>
              </div>
            }
          </div>
        }
      </section>

      <!-- Modal de Criar/Editar -->
      @if (showModal()) {
        <div class="modal-overlay" (click)="closeModal()">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>{{ editingVariable() ? 'Editar Variável' : 'Nova Variável' }}</h2>
              <button class="btn-close" (click)="closeModal()">✕</button>
            </div>

            <form [formGroup]="form" (ngSubmit)="onSubmit()" class="modal-body">
              <div class="form-group">
                <label for="key">Chave *</label>
                <input
                  type="text"
                  id="key"
                  formControlName="key"
                  placeholder="--primary-color"
                />
                <small>Use prefixo <code>--</code> para variáveis CSS</small>
              </div>

              <div class="form-group">
                <label for="type">Tipo</label>
                <div class="type-buttons">
                  <button 
                    type="button" 
                    class="type-btn" 
                    [class.active]="variableType === 'text'"
                    (click)="variableType = 'text'"
                  >
                    <span class="material-symbols-outlined">edit_note</span> Texto
                  </button>
                  <button 
                    type="button" 
                    class="type-btn" 
                    [class.active]="variableType === 'color'"
                    (click)="variableType = 'color'"
                  >
                    <span class="material-symbols-outlined">palette</span> Cor
                  </button>
                  <button 
                    type="button" 
                    class="type-btn" 
                    [class.active]="variableType === 'number'"
                    (click)="variableType = 'number'"
                  >
                    <span class="material-symbols-outlined">pin</span> Número
                  </button>
                  <button 
                    type="button" 
                    class="type-btn" 
                    [class.active]="variableType === 'url'"
                    (click)="variableType = 'url'"
                  >
                    <span class="material-symbols-outlined">link</span> URL
                  </button>
                </div>
              </div>

              <div class="form-group">
                <label for="value">Valor *</label>
                @if (variableType === 'color') {
                  <div class="color-input-wrapper">
                    <input 
                      type="color" 
                      [value]="form.get('value')?.value || '#667eea'"
                      (input)="onColorChange($event)"
                      class="color-picker"
                    />
                    <input
                      type="text"
                      id="value"
                      formControlName="value"
                      placeholder="#667eea"
                      class="color-text"
                    />
                  </div>
                } @else if (variableType === 'number') {
                  <input
                    type="number"
                    id="value"
                    formControlName="value"
                    placeholder="0"
                  />
                } @else if (variableType === 'url') {
                  <input
                    type="url"
                    id="value"
                    formControlName="value"
                    placeholder="https://exemplo.com"
                  />
                } @else {
                  <input
                    type="text"
                    id="value"
                    formControlName="value"
                    placeholder="Valor da variável"
                  />
                }
              </div>

              <div class="form-group">
                <label for="description">Descrição</label>
                <input
                  type="text"
                  id="description"
                  formControlName="description"
                  placeholder="Ex: Cor primária do tema"
                />
              </div>

              @if (error()) {
                <div class="alert alert-error">{{ error() }}</div>
              }

              <div class="modal-actions">
                <button type="button" class="btn-cancel" (click)="closeModal()">Cancelar</button>
                <button type="submit" class="btn-save" [disabled]="saving()">
                  {{ saving() ? 'Salvando...' : (editingVariable() ? 'Salvar Alterações' : 'Criar Variável') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Modal de Confirmação de Exclusão -->
      @if (showDeleteModal()) {
        <div class="modal-overlay" (click)="closeDeleteModal()">
          <div class="modal modal-delete" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2><span class="material-symbols-outlined">warning</span> Confirmar Exclusão</h2>
              <button class="btn-close" (click)="closeDeleteModal()">✕</button>
            </div>
            <div class="modal-body">
              <p class="delete-warning">
                Você está prestes a excluir a variável global <strong>{{ variableToDelete()?.key }}</strong>.
              </p>
              <p class="delete-info">
                <span class="material-symbols-outlined">info</span>
                <span>Esta ação irá remover esta variável de <strong>todos os blogs</strong> que a utilizam.</span>
              </p>
              <div class="modal-actions">
                <button type="button" class="btn-cancel" (click)="closeDeleteModal()">Cancelar</button>
                <button type="button" class="btn-delete-confirm" (click)="confirmDelete()" [disabled]="deleting()">
                  {{ deleting() ? 'Excluindo...' : 'Excluir de Todos' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .variables-page {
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
      border: none;
      border-radius: 8px;
      font-weight: 500;
      cursor: pointer;
      transition: opacity 0.2s;

      &:hover {
        opacity: 0.9;
      }
    }

    .variables-section {
      background: white;
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      min-height: 300px;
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

    .variables-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1rem;
      padding: 1.5rem;
    }

    .variable-card {
      background: #f8f9fa;
      border-radius: 10px;
      padding: 1rem;
      border: 1px solid #e8e8e8;
      transition: border-color 0.2s, box-shadow 0.2s;

      &:hover {
        border-color: #667eea;
        box-shadow: 0 2px 8px rgba(102, 126, 234, 0.1);
      }

      &.system-variable {
        background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
        border-color: #c7d2fe;
        
        .variable-key {
          background: #e0e7ff;
          color: #4f46e5;
        }
      }

      .variable-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 0.5rem;
      }

      .variable-key-wrapper {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }

      .system-badge {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border-radius: 6px;
        
        .material-symbols-outlined {
          font-size: 14px;
          color: white;
        }
      }

      .variable-key {
        background: #e9ecef;
        padding: 0.3rem 0.6rem;
        border-radius: 6px;
        font-size: 0.9rem;
        font-weight: 500;
        color: #333;
      }

      .variable-actions {
        display: flex;
        gap: 0.25rem;
      }

      .btn-icon {
        width: 28px;
        height: 28px;
        border: none;
        border-radius: 6px;
        background: transparent;
        cursor: pointer;
        font-size: 0.85rem;
        transition: background 0.2s;
        
        .material-symbols-outlined {
          font-size: 18px;
        }

        &:hover {
          background: #e0e0e0;
        }

        &.btn-delete:hover {
          background: #ffebee;
        }
      }

      .variable-value {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.5rem;

        .color-preview {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          border: 2px solid white;
          box-shadow: 0 1px 3px rgba(0,0,0,0.2);
          flex-shrink: 0;
        }

        .value-text {
          font-family: monospace;
          font-size: 0.95rem;
          color: #667eea;
          word-break: break-all;
        }
      }

      .variable-description {
        margin: 0;
        font-size: 0.8rem;
        color: #888;
      }
    }

    .empty-state {
      grid-column: 1 / -1;
      text-align: center;
      padding: 4rem 2rem;

      .empty-icon {
        font-size: 3rem;
        display: block;
        margin-bottom: 1rem;
      }

      h3 {
        margin: 0 0 0.5rem;
        color: #333;
      }

      p {
        margin: 0 0 1.5rem;
        color: #666;
      }

      .btn-add-empty {
        padding: 0.75rem 1.5rem;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border: none;
        border-radius: 8px;
        font-weight: 500;
        cursor: pointer;
      }
    }

    /* Modal */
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
      background: white;
      border-radius: 16px;
      width: 100%;
      max-width: 500px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid #f0f0f0;

      h2 {
        margin: 0;
        font-size: 1.25rem;
        color: #1a1a2e;
      }

      .btn-close {
        width: 32px;
        height: 32px;
        border: none;
        border-radius: 8px;
        background: #f0f0f0;
        cursor: pointer;
        font-size: 1rem;
        color: #666;

        &:hover {
          background: #e0e0e0;
        }
      }
    }

    .modal-body {
      padding: 1.5rem;
    }

    .form-group {
      margin-bottom: 1.25rem;

      label {
        display: block;
        margin-bottom: 0.5rem;
        font-weight: 500;
        color: #333;
        font-size: 0.9rem;
      }

      input {
        width: 100%;
        padding: 0.75rem;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        font-size: 0.95rem;
        box-sizing: border-box;
        transition: border-color 0.2s;

        &:focus {
          outline: none;
          border-color: #667eea;
        }
      }

      small {
        display: block;
        margin-top: 0.5rem;
        color: #888;
        font-size: 0.8rem;

        code {
          background: #f0f0f0;
          padding: 0.1rem 0.3rem;
          border-radius: 3px;
        }
      }
    }

    .type-buttons {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.5rem;

      .type-btn {
        padding: 0.6rem 0.5rem;
        border: 2px solid #e0e0e0;
        border-radius: 8px;
        background: white;
        cursor: pointer;
        font-size: 0.8rem;
        transition: all 0.2s;

        &:hover {
          border-color: #667eea;
        }

        &.active {
          border-color: #667eea;
          background: #f0f4ff;
          color: #667eea;
          font-weight: 500;
        }
      }
    }

    .color-input-wrapper {
      display: flex;
      gap: 0.75rem;
      align-items: center;

      .color-picker {
        width: 60px;
        height: 46px;
        padding: 4px;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        cursor: pointer;
        flex-shrink: 0;

        &::-webkit-color-swatch-wrapper {
          padding: 0;
        }

        &::-webkit-color-swatch {
          border: none;
          border-radius: 4px;
        }
      }

      .color-text {
        flex: 1;
        font-family: monospace;
      }
    }

    .alert {
      padding: 0.75rem 1rem;
      border-radius: 8px;
      margin-bottom: 1rem;
      font-size: 0.9rem;

      &.alert-error {
        background: #fee;
        color: #dc3545;
        border: 1px solid #fcc;
      }
    }

    .modal-actions {
      display: flex;
      gap: 0.75rem;
      justify-content: flex-end;
      padding-top: 1rem;
      border-top: 1px solid #f0f0f0;
      margin-top: 1.5rem;

      button {
        padding: 0.75rem 1.5rem;
        border: none;
        border-radius: 8px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.2s;
      }

      .btn-cancel {
        background: #f0f0f0;
        color: #333;

        &:hover {
          background: #e0e0e0;
        }
      }

      .btn-save {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;

        &:hover:not(:disabled) {
          opacity: 0.9;
        }

        &:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
      }

      .btn-delete-confirm {
        background: #dc3545;
        color: white;

        &:hover:not(:disabled) {
          background: #c82333;
        }

        &:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
      }
    }

    .modal-delete {
      .delete-warning {
        margin: 0 0 1rem;
        font-size: 1rem;
        color: #333;
        line-height: 1.5;

        strong {
          color: #1a1a2e;
        }
      }

      .delete-info {
        display: flex;
        align-items: flex-start;
        gap: 0.5rem;
        padding: 1rem;
        background: #fff3cd;
        border-radius: 8px;
        color: #856404;
        margin-bottom: 1rem;

        .material-symbols-outlined {
          font-size: 1.25rem;
          flex-shrink: 0;
          margin-top: 2px;
        }

        span:not(.material-symbols-outlined) {
          flex: 1;
          line-height: 1.5;
        }
      }
    }
  `,
})
export class VariableListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly adminApi = inject(AdminApiService);

  readonly variables = signal<VariableResponse[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly showModal = signal(false);
  readonly editingVariable = signal<VariableResponse | null>(null);
  readonly showDeleteModal = signal(false);
  readonly variableToDelete = signal<VariableResponse | null>(null);
  readonly deleting = signal(false);

  variableType: VariableType = 'text';

  readonly form: FormGroup = this.fb.group({
    key: ['', Validators.required],
    value: ['', Validators.required],
    description: [''],
  });

  ngOnInit(): void {
    this.loadVariables();
  }

  loadVariables(): void {
    this.loading.set(true);
    this.adminApi.getGlobalVariables().subscribe({
      next: (variables) => {
        this.variables.set(variables);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  isColor(value: string): boolean {
    return /^#([0-9A-Fa-f]{3}){1,2}$/.test(value) || /^rgb/.test(value);
  }

  detectType(value: string): VariableType {
    if (this.isColor(value)) return 'color';
    if (/^https?:\/\//.test(value)) return 'url';
    if (/^-?\d+(\.\d+)?$/.test(value)) return 'number';
    return 'text';
  }

  onColorChange(event: Event): void {
    const color = (event.target as HTMLInputElement).value;
    this.form.patchValue({ value: color });
  }

  openModal(variable?: VariableResponse): void {
    this.error.set(null);
    
    if (variable) {
      this.editingVariable.set(variable);
      this.variableType = this.detectType(variable.value);
      this.form.patchValue({
        key: variable.key,
        value: variable.value,
        description: variable.description || '',
      });
    } else {
      this.editingVariable.set(null);
      this.variableType = 'text';
      this.form.reset();
    }
    
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editingVariable.set(null);
    this.form.reset();
  }

  deleteVariable(variable: VariableResponse): void {
    this.variableToDelete.set(variable);
    this.showDeleteModal.set(true);
  }

  closeDeleteModal(): void {
    this.showDeleteModal.set(false);
    this.variableToDelete.set(null);
  }

  confirmDelete(): void {
    const variable = this.variableToDelete();
    if (!variable) return;

    this.deleting.set(true);
    this.adminApi.deleteVariable(variable.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.closeDeleteModal();
        this.loadVariables();
      },
      error: () => {
        this.deleting.set(false);
      }
    });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    const formValue = this.form.value;
    const request: VariableRequest = {
      key: formValue.key,
      value: formValue.value,
      scope: 'GLOBAL',
      description: formValue.description || undefined,
    };

    this.adminApi.updateVariable(request).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeModal();
        this.loadVariables();
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err.error?.message || 'Erro ao salvar variável');
      },
    });
  }
}
