import { Component, input, output, ViewEncapsulation, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CategoryResponse } from '../../../../../../core/models';

@Component({
  selector: 'app-category-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (show()) {
      <div class="modal-overlay" (click)="close.emit()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2>{{ editingCategory() ? 'Editar Categoria' : 'Nova Categoria' }}</h2>
            <button class="btn-close" (click)="close.emit()">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <form [formGroup]="form()" (ngSubmit)="save.emit()">
            <div class="modal-body">
              @if (error()) {
                <div class="error-message">{{ error() }}</div>
              }

              <div class="form-group">
                <label for="name">Nome *</label>
                <input id="name" type="text" formControlName="name" placeholder="Nome da categoria" />
              </div>

              <div class="form-group">
                <label for="slug">Slug</label>
                <input id="slug" type="text" formControlName="slug" placeholder="categoria-slug (gerado automaticamente)" />
              </div>

              <div class="form-group">
                <label for="description">Descrição</label>
                <textarea id="description" formControlName="description" rows="3" placeholder="Descrição da categoria"></textarea>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="icon">Ícone</label>
                  <input id="icon" type="text" formControlName="icon" placeholder="category" />
                  <small>Nome do ícone Material Symbols</small>
                </div>

                <div class="form-group">
                  <label for="color">Cor</label>
                  <div class="color-input-wrapper">
                    <input id="color" type="color" formControlName="color" />
                    <input type="text" formControlName="color" placeholder="#667eea" class="color-text" />
                  </div>
                </div>

                <div class="form-group">
                  <label for="displayOrder">Ordem</label>
                  <input id="displayOrder" type="number" formControlName="displayOrder" placeholder="0" />
                </div>
              </div>

              <div class="form-group image-upload">
                <label>Imagem</label>
                <div class="upload-area">
                  @if (imagePreview()) {
                    <div class="image-preview">
                      <img [src]="imagePreview()" alt="Preview" />
                      <button type="button" class="btn-remove-image" (click)="onRemoveImage()">
                        <span class="material-symbols-outlined">close</span>
                      </button>
                    </div>
                  } @else {
                    <label class="upload-label" for="imageInput">
                      <span class="material-symbols-outlined">cloud_upload</span>
                      <span>Clique para enviar uma imagem</span>
                    </label>
                  }
                  <input #imageInputRef id="imageInput" type="file" accept="image/*" (change)="imageSelected.emit($event)" hidden />
                </div>
              </div>

              <div class="form-row checkboxes">
                <div class="form-group checkbox-group">
                  <label class="checkbox-label">
                    <input type="checkbox" formControlName="forPosts" />
                    <span>Usar em Posts</span>
                  </label>
                  <small>Esta categoria estará disponível para posts</small>
                </div>

                <div class="form-group checkbox-group">
                  <label class="checkbox-label">
                    <input type="checkbox" formControlName="forProducts" />
                    <span>Usar em Produtos</span>
                  </label>
                  <small>Esta categoria estará disponível para produtos</small>
                </div>
              </div>

              <div class="form-row checkboxes">
                <div class="form-group checkbox-group">
                  <label class="checkbox-label">
                    <input type="checkbox" formControlName="active" />
                    <span>Ativa</span>
                  </label>
                </div>

                <div class="form-group checkbox-group">
                  <label class="checkbox-label">
                    <input type="checkbox" formControlName="featured" />
                    <span>Destaque</span>
                  </label>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn-secondary" (click)="close.emit()">Cancelar</button>
              <button type="submit" class="btn-primary" [disabled]="saving() || form().invalid">
                @if (saving()) {
                  <span class="spinner-small"></span>
                } @else {
                  {{ editingCategory() ? 'Salvar' : 'Criar' }}
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: [`
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }

    .modal-content {
      background: var(--card-bg, #fff);
      border-radius: 0.5rem;
      width: 100%;
      max-width: 600px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.5rem;
      border-bottom: 1px solid var(--border-color, #e5e7eb);

      h2 {
        margin: 0;
        font-size: 1.25rem;
      }

      .btn-close {
        background: none;
        border: none;
        cursor: pointer;
        padding: 0.25rem;
        color: var(--text-secondary, #6b7280);

        &:hover {
          color: var(--text-primary, #111827);
        }
      }
    }

    .modal-body {
      padding: 1.5rem;
      overflow-y: auto;
      flex: 1;
    }

    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      padding: 1rem 1.5rem;
      border-top: 1px solid var(--border-color, #e5e7eb);
    }

    .error-message {
      background: #fef2f2;
      color: #dc2626;
      padding: 0.75rem;
      border-radius: 0.375rem;
      margin-bottom: 1rem;
      font-size: 0.875rem;
    }

    .form-group {
      margin-bottom: 1rem;

      label {
        display: block;
        font-weight: 500;
        margin-bottom: 0.375rem;
        font-size: 0.875rem;
        color: var(--text-primary, #111827);
      }

      input[type="text"],
      input[type="number"],
      textarea {
        width: 100%;
        padding: 0.5rem 0.75rem;
        border: 1px solid var(--border-color, #d1d5db);
        border-radius: 0.375rem;
        font-size: 0.875rem;
        transition: border-color 0.15s;

        &:focus {
          outline: none;
          border-color: var(--primary-color, #667eea);
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
      }

      small {
        display: block;
        margin-top: 0.25rem;
        font-size: 0.75rem;
        color: var(--text-secondary, #6b7280);
      }
    }

    .form-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;

      &.checkboxes {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    .color-input-wrapper {
      display: flex;
      gap: 0.5rem;

      input[type="color"] {
        width: 40px;
        height: 36px;
        padding: 0;
        border: 1px solid var(--border-color, #d1d5db);
        border-radius: 0.375rem;
        cursor: pointer;
      }

      .color-text {
        flex: 1;
      }
    }

    .image-upload {
      .upload-area {
        border: 2px dashed var(--border-color, #d1d5db);
        border-radius: 0.5rem;
        padding: 1rem;
        text-align: center;
      }

      .upload-label {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;
        cursor: pointer;
        padding: 1rem;
        color: var(--text-secondary, #6b7280);

        &:hover {
          color: var(--primary-color, #667eea);
        }

        .material-symbols-outlined {
          font-size: 2rem;
        }
      }

      .image-preview {
        position: relative;
        display: inline-block;

        img {
          max-width: 200px;
          max-height: 150px;
          object-fit: cover;
          border-radius: 0.375rem;
        }

        .btn-remove-image {
          position: absolute;
          top: -0.5rem;
          right: -0.5rem;
          background: #dc2626;
          color: white;
          border: none;
          border-radius: 50%;
          width: 24px;
          height: 24px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;

          .material-symbols-outlined {
            font-size: 1rem;
          }
        }
      }
    }

    .checkbox-group {
      .checkbox-label {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        cursor: pointer;
        font-weight: 500;

        input[type="checkbox"] {
          width: 1rem;
          height: 1rem;
          accent-color: var(--primary-color, #667eea);
        }
      }
    }

    .btn-primary {
      padding: 0.5rem 1rem;
      background: var(--primary-color, #667eea);
      color: white;
      border: none;
      border-radius: 0.375rem;
      cursor: pointer;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 0.5rem;

      &:hover:not(:disabled) {
        background: var(--primary-hover, #5a67d8);
      }

      &:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
    }

    .btn-secondary {
      padding: 0.5rem 1rem;
      background: var(--secondary-bg, #f3f4f6);
      color: var(--text-primary, #111827);
      border: 1px solid var(--border-color, #d1d5db);
      border-radius: 0.375rem;
      cursor: pointer;
      font-weight: 500;

      &:hover {
        background: var(--hover-bg, #e5e7eb);
      }
    }

    .spinner-small {
      width: 1rem;
      height: 1rem;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class CategoryModalComponent {
  show = input(false);
  form = input.required<FormGroup>();
  saving = input(false);
  error = input<string | null>(null);
  editingCategory = input<CategoryResponse | null>(null);
  imagePreview = input<string | null>(null);

  close = output<void>();
  save = output<void>();
  imageSelected = output<Event>();
  removeImage = output<void>();

  imageInputRef!: ElementRef<HTMLInputElement>;

  onRemoveImage(): void {
    // Reset the file input so the same file can be selected again
    const input = document.getElementById('imageInput') as HTMLInputElement;
    if (input) {
      input.value = '';
    }
    this.removeImage.emit();
  }
}
