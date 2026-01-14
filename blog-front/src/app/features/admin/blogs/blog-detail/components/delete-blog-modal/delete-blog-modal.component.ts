import { Component, input, output, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BlogResponse } from '../../../../../../core/models';

@Component({
  selector: 'app-delete-blog-modal',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="modal-overlay" (click)="close.emit()">
      <div class="modal modal-small" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2><span class="material-symbols-outlined">warning</span> Confirmar Exclusão</h2>
          <button class="btn-close" (click)="close.emit()">✕</button>
        </div>
        <div class="modal-body">
          <p class="delete-warning">Excluir <strong>{{ blog()?.name }}</strong>?</p>
          <p class="delete-info">Isso removerá permanentemente:</p>
          <ul class="delete-list">
            <li>Variáveis do blog</li>
            <li>Posts associados</li>
            <li>Produtos associados</li>
          </ul>
          <div class="modal-actions">
            <button type="button" class="btn-cancel" (click)="close.emit()">Cancelar</button>
            <button type="button" class="btn-danger" (click)="confirm.emit()" [disabled]="deleting()">
              {{ deleting() ? 'Excluindo...' : 'Excluir' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class DeleteBlogModalComponent {
  blog = input<BlogResponse | null>(null);
  deleting = input(false);

  close = output<void>();
  confirm = output<void>();
}
