import { Component, ElementRef, input, output, viewChild, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-product-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="modal-overlay" (click)="close.emit()">
      <div class="modal" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2>Novo Produto</h2>
          <button class="btn-close" (click)="close.emit()">✕</button>
        </div>
        <form [formGroup]="form()" (ngSubmit)="save.emit()" class="modal-body">
          <div class="form-row">
            <div class="form-group">
              <label for="prodName">Nome *</label>
              <input type="text" id="prodName" formControlName="name" />
            </div>
            <div class="form-group">
              <label for="prodBrand">Marca</label>
              <input type="text" id="prodBrand" formControlName="brand" />
            </div>
          </div>
          <div class="form-group">
            <label for="prodDesc">Descrição</label>
            <textarea id="prodDesc" formControlName="description" rows="2"></textarea>
          </div>
          <div class="form-group">
            <label>Imagem</label>
            <div class="image-upload-area">
              @if (imagePreview()) {
                <div class="image-preview">
                  <img [src]="imagePreview()" alt="Preview" />
                  <button type="button" (click)="removeImage.emit()" class="remove-image">✕</button>
                </div>
              } @else {
                <div class="upload-placeholder" (click)="imageInput.click()">
                  <span><span class="material-symbols-outlined">photo_camera</span> Clique para selecionar</span>
                </div>
              }
              <input #imageInput type="file" accept="image/*" (change)="onImageSelected($event)" style="display: none" />
            </div>
            <input type="url" formControlName="imageUrl" placeholder="Ou insira uma URL" class="mt-1" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="prodCategory">Categoria</label>
              <input type="text" id="prodCategory" formControlName="category" />
            </div>
            <div class="form-group">
              <label for="prodRating">Avaliação</label>
              <input type="number" id="prodRating" formControlName="rating" step="0.1" min="0" max="5" />
            </div>
          </div>
          @if (error()) {
            <div class="alert alert-error">{{ error() }}</div>
          }
          <div class="modal-actions">
            <button type="button" class="btn-cancel" (click)="close.emit()">Cancelar</button>
            <button type="submit" class="btn-save" [disabled]="saving()">
              {{ saving() ? 'Salvando...' : 'Criar' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class ProductModalComponent {
  imageInput = viewChild.required<ElementRef<HTMLInputElement>>('imageInput');

  form = input.required<FormGroup>();
  saving = input(false);
  error = input<string | null>(null);
  imagePreview = input<string | null>(null);

  close = output<void>();
  save = output<void>();
  imageSelected = output<File>();
  removeImage = output<void>();

  onImageSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.imageSelected.emit(file);
    }
  }
}
