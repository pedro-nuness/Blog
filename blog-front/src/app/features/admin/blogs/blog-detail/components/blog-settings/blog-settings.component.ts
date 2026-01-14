import { Component, input, output, ViewEncapsulation } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { BlogResponse } from '../../../../../../core/models';

@Component({
  selector: 'app-blog-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DatePipe],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="settings-tab">
      <form [formGroup]="form()" (ngSubmit)="save.emit()" class="settings-form">
        <div class="form-card">
          <h3>Informações Básicas</h3>
          <div class="form-group">
            <label for="name">Nome do Blog *</label>
            <input type="text" id="name" formControlName="name" />
          </div>
          <div class="form-group">
            <label>Slug</label>
            <div class="slug-display">
              <code>/{{ blog().slug }}</code>
              <small>O slug não pode ser alterado</small>
            </div>
          </div>
          <div class="form-group">
            <label for="baseUrl">URL Base *</label>
            <input type="url" id="baseUrl" formControlName="baseUrl" />
          </div>
          <div class="form-group">
            <label for="status">Status</label>
            <select id="status" formControlName="status">
              <option value="ACTIVE">Ativo</option>
              <option value="INACTIVE">Inativo</option>
              <option value="SUSPENDED">Suspenso</option>
            </select>
          </div>
        </div>
        <div class="form-actions">
          @if (error()) {
            <div class="alert alert-error">{{ error() }}</div>
          }
          @if (success()) {
            <div class="alert alert-success">{{ success() }}</div>
          }
          <button type="submit" class="btn-save" [disabled]="saving()">
            {{ saving() ? 'Salvando...' : 'Salvar Alterações' }}
          </button>
        </div>
      </form>
      <div class="info-card">
        <h3><span class="material-symbols-outlined">info</span> Informações</h3>
        <dl>
          <dt>ID</dt>
          <dd><code>{{ blog().id }}</code></dd>
          <dt>Criado em</dt>
          <dd>{{ blog().createdAt | date:'dd/MM/yyyy HH:mm' }}</dd>
          <dt>Atualizado em</dt>
          <dd>{{ blog().updatedAt | date:'dd/MM/yyyy HH:mm' }}</dd>
        </dl>
      </div>
    </div>
  `
})
export class BlogSettingsComponent {
  blog = input.required<BlogResponse>();
  form = input.required<FormGroup>();
  saving = input(false);
  error = input<string | null>(null);
  success = input<string | null>(null);

  save = output<void>();
}
