import { Component, input, output, signal, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { VariableResponse } from '../../../../../../core/models';

@Component({
  selector: 'app-variable-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="modal-overlay" (click)="close.emit()">
      <div class="modal" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h2>{{ editing() ? 'Editar Variável' : 'Nova Variável' }}</h2>
          <button class="btn-close" (click)="close.emit()">✕</button>
        </div>
        <form [formGroup]="form()" (ngSubmit)="save.emit()" class="modal-body">
          <div class="form-group">
            <label for="varKey">Chave *</label>
            <input type="text" id="varKey" formControlName="key" placeholder="--primary-color" />
          </div>
          <div class="form-group">
            <label>Tipo</label>
            <div class="type-buttons">
              <button type="button" class="type-btn" [class.active]="variableType() === 'text'" (click)="variableType.set('text')"><span class="material-symbols-outlined">edit_note</span> Texto</button>
              <button type="button" class="type-btn" [class.active]="variableType() === 'color'" (click)="variableType.set('color')"><span class="material-symbols-outlined">palette</span> Cor</button>
              <button type="button" class="type-btn" [class.active]="variableType() === 'number'" (click)="variableType.set('number')"><span class="material-symbols-outlined">pin</span> Número</button>
              <button type="button" class="type-btn" [class.active]="variableType() === 'url'" (click)="variableType.set('url')"><span class="material-symbols-outlined">link</span> URL</button>
            </div>
          </div>
          <div class="form-group">
            <label for="varValue">Valor *</label>
            @if (variableType() === 'color') {
              <div class="color-input-wrapper">
                <input type="color" [value]="form().get('value')?.value || '#667eea'" (input)="onColorChange($event)" class="color-picker" />
                <input type="text" id="varValue" formControlName="value" placeholder="#667eea" class="color-text" />
              </div>
            } @else {
              <input [type]="variableType() === 'number' ? 'number' : variableType() === 'url' ? 'url' : 'text'" id="varValueAlt" formControlName="value" />
            }
          </div>
          <div class="form-group">
            <label for="varDesc">Descrição</label>
            <input type="text" id="varDesc" formControlName="description" />
          </div>
          @if (error()) {
            <div class="alert alert-error">{{ error() }}</div>
          }
          <div class="modal-actions">
            <button type="button" class="btn-cancel" (click)="close.emit()">Cancelar</button>
            <button type="submit" class="btn-save" [disabled]="saving()">
              {{ saving() ? 'Salvando...' : (editing() ? 'Salvar' : 'Criar') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class VariableModalComponent {
  form = input.required<FormGroup>();
  editing = input<VariableResponse | null>(null);
  saving = input(false);
  error = input<string | null>(null);
  initialType = input<'text' | 'color' | 'number' | 'url'>('text');

  variableType = signal<'text' | 'color' | 'number' | 'url'>('text');

  close = output<void>();
  save = output<void>();

  ngOnInit(): void {
    this.variableType.set(this.initialType());
  }

  ngOnChanges(): void {
    this.variableType.set(this.initialType());
  }

  onColorChange(event: Event): void {
    const color = (event.target as HTMLInputElement).value;
    this.form().patchValue({ value: color });
  }
}
