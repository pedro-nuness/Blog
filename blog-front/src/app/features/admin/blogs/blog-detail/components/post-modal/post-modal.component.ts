import { Component, input, output, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-post-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="modal-overlay" (click)="close.emit()">
      <div class="modal modal-large" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2>Novo Post</h2>
          <button class="btn-close" (click)="close.emit()">✕</button>
        </div>
        <form [formGroup]="form()" (ngSubmit)="save.emit()" class="modal-body">
          <div class="form-group">
            <label for="postTitle">Título *</label>
            <input type="text" id="postTitle" formControlName="title" placeholder="Título do post" />
          </div>
          <div class="form-group">
            <label for="postSlug">Slug *</label>
            <input type="text" id="postSlug" formControlName="slug" placeholder="url-do-post" />
            <small class="form-hint">URL amigável para o post (sem espaços, use hífens)</small>
          </div>
          <div class="form-group">
            <label for="postExcerpt">Resumo</label>
            <textarea id="postExcerpt" formControlName="excerpt" rows="2" placeholder="Breve descrição do post"></textarea>
          </div>
          <div class="form-group">
            <label for="postContent">Conteúdo *</label>
            <textarea id="postContent" formControlName="content" rows="8" placeholder="Conteúdo do post em Markdown ou HTML"></textarea>
          </div>
          @if (error()) {
            <div class="alert alert-error">{{ error() }}</div>
          }
          <div class="modal-actions">
            <button type="button" class="btn-cancel" (click)="close.emit()">Cancelar</button>
            <button type="submit" class="btn-save" [disabled]="saving()">
              {{ saving() ? 'Salvando...' : 'Criar Post' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class PostModalComponent {
  form = input.required<FormGroup>();
  saving = input(false);
  error = input<string | null>(null);

  close = output<void>();
  save = output<void>();
}
