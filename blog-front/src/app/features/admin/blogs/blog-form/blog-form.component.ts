import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminApiService } from '../../../../core/services';
import { CreateBlogRequest } from '../../../../core/models';

@Component({
  selector: 'app-blog-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="blog-form-page">
      <header class="page-header">
        <div>
          <a routerLink="/admin/blogs" class="back-link">← Voltar</a>
          <h1>Novo Blog</h1>
          <p>Crie um novo blog na plataforma</p>
        </div>
      </header>

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form-card">
        <div class="form-group">
          <label for="name">Nome do Blog *</label>
          <input
            type="text"
            id="name"
            formControlName="name"
            placeholder="Meu Blog Incrível"
            (input)="generateSlug()"
          />
          @if (isFieldInvalid('name')) {
            <span class="error">Nome é obrigatório</span>
          }
        </div>

        <div class="form-group">
          <label for="slug">Slug *</label>
          <div class="slug-input">
            <span class="slug-prefix">/</span>
            <input
              type="text"
              id="slug"
              formControlName="slug"
              placeholder="meu-blog"
            />
          </div>
          @if (isFieldInvalid('slug')) {
            <span class="error">Slug inválido (apenas letras minúsculas, números e hífens)</span>
          }
          <small>O slug será usado na URL e não pode ser alterado depois</small>
        </div>

        <div class="form-group">
          <label for="baseUrl">URL Base *</label>
          <input
            type="url"
            id="baseUrl"
            formControlName="baseUrl"
            placeholder="https://meublog.com"
          />
          @if (isFieldInvalid('baseUrl')) {
            <span class="error">URL válida é obrigatória</span>
          }
        </div>

        <div class="form-actions">
          @if (error()) {
            <div class="alert alert-error">{{ error() }}</div>
          }
          
          <button type="button" routerLink="/admin/blogs" class="btn-cancel">
            Cancelar
          </button>
          <button type="submit" [disabled]="saving()" class="btn-save">
            {{ saving() ? 'Criando...' : 'Criar Blog' }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: `
    .blog-form-page {
      padding: 2rem;
      max-width: 600px;
    }

    .page-header {
      margin-bottom: 2rem;

      .back-link {
        color: #667eea;
        text-decoration: none;
        font-size: 0.9rem;
        display: inline-block;
        margin-bottom: 0.5rem;

        &:hover {
          text-decoration: underline;
        }
      }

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

    .form-card {
      background: white;
      border-radius: 12px;
      padding: 2rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
    }

    .form-group {
      margin-bottom: 1.5rem;

      label {
        display: block;
        margin-bottom: 0.5rem;
        font-weight: 500;
        color: #333;
      }

      input {
        width: 100%;
        padding: 0.75rem;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        font-size: 0.95rem;
        box-sizing: border-box;

        &:focus {
          outline: none;
          border-color: #667eea;
        }
      }

      .error {
        display: block;
        margin-top: 0.5rem;
        color: #dc3545;
        font-size: 0.85rem;
      }

      small {
        display: block;
        margin-top: 0.5rem;
        color: #888;
        font-size: 0.85rem;
      }
    }

    .slug-input {
      display: flex;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      overflow: hidden;

      &:focus-within {
        border-color: #667eea;
      }

      .slug-prefix {
        display: flex;
        align-items: center;
        padding: 0.75rem;
        background: #f8f9fa;
        color: #666;
        border-right: 1px solid #e0e0e0;
      }

      input {
        border: none;
        border-radius: 0;

        &:focus {
          outline: none;
        }
      }
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 1rem;
      margin-top: 2rem;
      padding-top: 1.5rem;
      border-top: 1px solid #f0f0f0;

      .alert-error {
        flex: 1;
        padding: 0.75rem 1rem;
        background: #fee;
        color: #dc3545;
        border-radius: 8px;
        font-size: 0.9rem;
      }

      .btn-cancel {
        padding: 0.75rem 1.5rem;
        background: #f0f0f0;
        color: #333;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        text-decoration: none;
        font-weight: 500;

        &:hover {
          background: #e0e0e0;
        }
      }

      .btn-save {
        padding: 0.75rem 1.5rem;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border: none;
        border-radius: 8px;
        font-weight: 500;
        cursor: pointer;

        &:hover:not(:disabled) {
          opacity: 0.9;
        }

        &:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }
      }
    }
  `,
})
export class BlogFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly adminApi = inject(AdminApiService);

  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly form: FormGroup = this.fb.group({
    name: ['', Validators.required],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
    baseUrl: ['', [Validators.required, Validators.pattern(/^https?:\/\/.+/)]],
  });

  isFieldInvalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && control.touched;
  }

  generateSlug(): void {
    const name = this.form.get('name')?.value || '';
    const slug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
    this.form.patchValue({ slug });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    const formValue = this.form.value;
    const request: CreateBlogRequest = {
      name: formValue.name,
      slug: formValue.slug,
      baseUrl: formValue.baseUrl,
    };

    this.adminApi.createBlog(request).subscribe({
      next: (created) => {
        this.router.navigate(['/admin/blogs', created.slug]);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err.error?.message || 'Erro ao criar blog');
      },
    });
  }
}
