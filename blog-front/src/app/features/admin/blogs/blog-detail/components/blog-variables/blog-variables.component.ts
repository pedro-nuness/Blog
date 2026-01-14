import { Component, input, output, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VariableResponse } from '../../../../../../core/models';

@Component({
  selector: 'app-blog-variables',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="variables-tab">
      <div class="tab-header">
        <div>
          <h3>Variáveis do Blog</h3>
          <p>Sobrescreva variáveis globais para este blog</p>
        </div>
        <button class="btn-add" (click)="add.emit()">+ Nova Variável</button>
      </div>
      @if (loading()) {
        <div class="loading-small">
          <div class="spinner"></div>
        </div>
      } @else {
        <div class="variables-grid">
          @for (variable of variables(); track variable.id) {
            <div class="variable-card">
              <div class="variable-header">
                <code class="variable-key">{{ variable.key }}</code>
                <div class="variable-actions">
                  <button (click)="edit.emit(variable)" class="btn-icon"><span class="material-symbols-outlined">edit</span></button>
                  <button (click)="delete.emit(variable)" class="btn-icon btn-icon-delete"><span class="material-symbols-outlined">delete</span></button>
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
              <h4>Nenhuma variável específica</h4>
              <p>Este blog usa as variáveis globais.</p>
              <button class="btn-add-empty" (click)="add.emit()">+ Criar variável</button>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class BlogVariablesComponent {
  variables = input.required<VariableResponse[]>();
  loading = input(false);

  add = output<void>();
  edit = output<VariableResponse>();
  delete = output<VariableResponse>();

  isColor(value: string): boolean {
    return /^#([0-9A-F]{3}){1,2}$/i.test(value) || /^(rgb|hsl)a?\(/.test(value);
  }
}
