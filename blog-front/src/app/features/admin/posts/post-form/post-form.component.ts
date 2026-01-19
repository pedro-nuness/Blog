import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { AdminApiService } from '../../../../core/services';
import { PostResponse, CreatePostRequest, UpdatePostRequest, PostProductResponse, ProductResponse, AddProductToPostRequest, CategoryResponse } from '../../../../core/models';
import { environment } from '../../../../../environments/environment';
import { marked } from 'marked';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';

@Component({
  selector: 'app-post-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink],
  template: `
    <div class="post-form-page">
      <header class="page-header">
        <div>
          <a [routerLink]="['/admin/blogs', blogSlug()]" class="back-link">← Voltar para o blog</a>
          <h1>{{ isEditing() ? 'Editar Post' : 'Novo Post' }}</h1>
        </div>
      </header>

      <form [formGroup]="form" (ngSubmit)="onSubmit()">
        <div class="form-layout">
          <div class="form-main">
            <div class="form-card">
              <div class="form-group">
                <label for="title">Título *</label>
                <input
                  type="text"
                  id="title"
                  formControlName="title"
                  placeholder="Digite o título do post"
                  (input)="generateSlug()"
                />
                @if (isFieldInvalid('title')) {
                  <span class="error">Título é obrigatório (mín. 3 caracteres)</span>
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
                    placeholder="url-do-post"
                  />
                </div>
                @if (isFieldInvalid('slug')) {
                  <span class="error">Slug inválido (apenas letras minúsculas, números e hífens)</span>
                }
              </div>

              <div class="form-group content-editor">
                <label>Conteúdo * <span class="markdown-hint">Suporta Markdown</span></label>
                
                <div class="editor-tabs">
                  <button 
                    type="button" 
                    class="tab" 
                    [class.active]="activeTab() === 'write'"
                    (click)="activeTab.set('write')"
                  >
                    ✏️ Escrever
                  </button>
                  <button 
                    type="button" 
                    class="tab" 
                    [class.active]="activeTab() === 'preview'"
                    (click)="activeTab.set('preview')"
                  >
                    <span class="material-symbols-outlined">visibility</span> Preview
                  </button>
                </div>

                <div class="editor-container">
                  @if (activeTab() === 'write') {
                    <textarea
                      id="content"
                      formControlName="content"
                      rows="20"
                      placeholder="Escreva o conteúdo do post em Markdown...

# Título
## Subtítulo

Parágrafo com **negrito** e *itálico*.

- Item de lista
- Outro item

\`\`\`javascript
const code = 'exemplo';
\`\`\`

[Link](https://exemplo.com)
"
                    ></textarea>
                  } @else {
                    <div class="preview-container markdown-body">
                      @if (form.get('content')?.value) {
                        <div [innerHTML]="renderedPreview()"></div>
                      } @else {
                        <p class="preview-empty">Nada para visualizar ainda...</p>
                      }
                    </div>
                  }
                </div>

                @if (isFieldInvalid('content')) {
                  <span class="error">Conteúdo é obrigatório</span>
                }
              </div>

              <div class="form-group">
                <label for="excerpt">Resumo</label>
                <textarea
                  id="excerpt"
                  formControlName="excerpt"
                  rows="3"
                  placeholder="Um breve resumo do post para exibição em listagens..."
                ></textarea>
              </div>
            </div>

            <!-- Imagem Destacada - Movido para área principal -->
            <div class="form-card">
              <h3><span class="material-symbols-outlined">image</span> Imagem Destacada</h3>
              <div class="form-group">
                <div 
                  class="image-dropzone"
                  [class.has-image]="imagePreview() || existingImageUrl()"
                  [class.dragover]="isDragOver()"
                  (dragover)="onDragOver($event)"
                  (dragleave)="onDragLeave($event)"
                  (drop)="onDrop($event)"
                  (click)="fileInput.click()"
                >
                  @if (imagePreview()) {
                    <img [src]="imagePreview()" alt="Preview" class="image-preview" />
                    <button type="button" class="remove-image" (click)="removeImage($event)">
                      <span class="material-symbols-outlined">close</span>
                    </button>
                  } @else if (existingImageUrl()) {
                    <img [src]="existingImageUrl()" alt="Imagem atual" class="image-preview" />
                    <button type="button" class="remove-image" (click)="removeImage($event)">
                      <span class="material-symbols-outlined">close</span>
                    </button>
                  } @else {
                    <div class="dropzone-content">
                      <span class="icon material-symbols-outlined">add_photo_alternate</span>
                      <p>Clique ou arraste uma imagem</p>
                      <small>PNG, JPG, GIF, WebP (máx. 20MB)</small>
                    </div>
                  }
                </div>
                <input 
                  type="file" 
                  #fileInput 
                  (change)="onFileSelected($event)"
                  accept="image/*"
                  style="display: none"
                />
                @if (selectedFile()) {
                  <small class="file-info"><span class="material-symbols-outlined">attach_file</span> {{ selectedFile()?.name }}</small>
                }
              </div>
            </div>

            <!-- Produtos Vinculados - Movido para área principal -->
            @if (isEditing()) {
              <div class="form-card products-card">
                <h3><span class="material-symbols-outlined">inventory_2</span> Produtos Vinculados</h3>
                
                <!-- Lista de produtos vinculados -->
                @if (postProducts().length > 0) {
                  <div class="linked-products">
                    @for (pp of postProducts(); track pp.id) {
                      <div class="linked-product" [class.featured]="pp.featured">
                        <div class="product-image">
                          @if (pp.imageUrl) {
                            <img [src]="getProductImageUrl(pp)" [alt]="pp.name" />
                          } @else {
                            <span class="no-image material-symbols-outlined">inventory_2</span>
                          }
                        </div>
                        <div class="product-info">
                          <span class="product-name">{{ pp.customTitle || pp.name }}</span>
                          @if (pp.featured) {
                            <span class="featured-badge"><span class="material-symbols-outlined">star</span> Destaque</span>
                          }
                          <span class="product-position">Posição: {{ pp.position }}</span>
                        </div>
                        <div class="product-actions">
                          <button type="button" (click)="editPostProduct(pp)" class="btn-edit-small" title="Editar"><span class="material-symbols-outlined">edit</span></button>
                          <button type="button" (click)="removePostProduct(pp)" class="btn-remove-small" title="Remover"><span class="material-symbols-outlined">delete</span></button>
                        </div>
                      </div>
                    }
                  </div>
                } @else {
                  <div class="no-products">
                    <span class="material-symbols-outlined">shopping_cart</span>
                    <p>Nenhum produto vinculado ainda.</p>
                  </div>
                }

                <!-- Adicionar produto -->
                <div class="add-product-section">
                  <div class="product-search">
                    <span class="search-icon material-symbols-outlined">search</span>
                    <input
                      type="text"
                      placeholder="Buscar produto para adicionar..."
                      [value]="productSearchTerm()"
                      (input)="onProductSearch($event)"
                    />
                    @if (searchingProducts()) {
                      <span class="searching-spinner"></span>
                    }
                  </div>

                  @if (searchResults().length > 0) {
                    <div class="search-results">
                      @for (product of searchResults(); track product.id) {
                        <div class="search-result" (click)="selectProductToAdd(product)">
                          <span class="result-name">{{ product.name }}</span>
                          @if (product.brand) {
                            <span class="result-brand">{{ product.brand }}</span>
                          }
                        </div>
                      }
                    </div>
                  }

                  @if (selectedProductToAdd()) {
                    <div class="add-product-form">
                      <h4><span class="material-symbols-outlined">add_circle</span> Adicionar: {{ selectedProductToAdd()?.name }}</h4>
                      <div class="mini-form">
                        <div class="mini-form-row">
                          <label>Posição</label>
                          <input
                            type="number"
                            [(ngModel)]="newProductPosition"
                            min="0"
                            placeholder="0"
                          />
                        </div>
                        <div class="mini-form-row checkbox-row">
                          <label>
                            <input type="checkbox" [(ngModel)]="newProductFeatured" />
                            <span class="material-symbols-outlined">star</span> Marcar como Destaque
                          </label>
                        </div>
                        <div class="mini-form-row">
                          <label>Título personalizado</label>
                          <input
                            type="text"
                            [(ngModel)]="newProductCustomTitle"
                            [placeholder]="selectedProductToAdd()?.name || ''"
                          />
                        </div>
                        <div class="mini-form-row">
                          <label>Descrição personalizada</label>
                          <textarea
                            [(ngModel)]="newProductCustomDescription"
                            rows="2"
                            placeholder="Opcional..."
                          ></textarea>
                        </div>
                        <div class="mini-form-actions">
                          <button type="button" (click)="cancelAddProduct()" class="btn-cancel-small">Cancelar</button>
                          <button type="button" (click)="confirmAddProduct()" class="btn-confirm-small" [disabled]="addingProduct()">
                            {{ addingProduct() ? 'Adicionando...' : 'Adicionar Produto' }}
                          </button>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          </div>

          <div class="form-sidebar">
            <div class="form-card">
              <h3><span class="material-symbols-outlined">publish</span> Publicação</h3>

              @if (isEditing()) {
                <div class="form-group">
                  <label for="status">Status</label>
                  <select id="status" formControlName="status" class="status-select">
                    <option value="DRAFT">Rascunho</option>
                    <option value="PUBLISHED">Publicado</option>
                    <option value="SCHEDULED">Agendado</option>
                    <option value="ARCHIVED">Arquivado</option>
                  </select>
                </div>
              }

              <div class="form-group">
                <label for="publishedAt">
                  @if (form.get('status')?.value === 'SCHEDULED') {
                    Data de Publicação *
                  } @else {
                    Data de Publicação
                  }
                </label>
                <input
                  type="datetime-local"
                  id="publishedAt"
                  formControlName="publishedAt"
                  [required]="form.get('status')?.value === 'SCHEDULED'"
                />
                @if (form.get('status')?.value === 'SCHEDULED') {
                  <small>O post será publicado automaticamente nesta data</small>
                } @else {
                  <small>Deixe vazio para usar a data atual</small>
                }
              </div>
            </div>

            <div class="form-card">
              <h3><span class="material-symbols-outlined">search</span> SEO</h3>

              <div class="form-group">
                <label for="metaTitle">Meta Title</label>
                <input
                  type="text"
                  id="metaTitle"
                  formControlName="metaTitle"
                  placeholder="Título para SEO"
                />
              </div>

              <div class="form-group">
                <label for="metaDescription">Meta Description</label>
                <textarea
                  id="metaDescription"
                  formControlName="metaDescription"
                  rows="3"
                  placeholder="Descrição para SEO"
                ></textarea>
              </div>

              <div class="form-group">
                <label for="metaKeywords">Keywords</label>
                <input
                  type="text"
                  id="metaKeywords"
                  formControlName="metaKeywords"
                  placeholder="Palavras-chave separadas por vírgula"
                />
                <small class="form-hint">Ex: tecnologia, programação, angular</small>
              </div>
            </div>

            <div class="form-card">
              <h3><span class="material-symbols-outlined">category</span> Categorias</h3>
              
              @if (loadingCategories()) {
                <p class="loading-text">Carregando categorias...</p>
              } @else if (categories().length > 0) {
                <div class="categories-grid">
                  @for (category of categories(); track category.id) {
                    <label class="category-checkbox">
                      <input
                        type="checkbox"
                        [checked]="selectedCategoryIds().includes(category.id)"
                        (change)="toggleCategory(category.id)"
                      />
                      <span class="category-label">
                        <span class="material-symbols-outlined" [style.color]="category.color">{{ category.icon || 'folder' }}</span>
                        {{ category.name }}
                      </span>
                    </label>
                  }
                </div>
              } @else {
                <p class="no-data">Nenhuma categoria disponível</p>
              }
            </div>
          </div>
        </div>

        <div class="form-actions">
          @if (error()) {
            <div class="alert alert-error">{{ error() }}</div>
          }
          
          <button type="button" [routerLink]="['/admin/blogs', blogSlug()]" class="btn-cancel">
            Cancelar
          </button>
          <button type="submit" [disabled]="saving()" class="btn-save">
            @if (saving()) {
              Salvando...
            } @else {
              {{ isEditing() ? 'Salvar Alterações' : 'Salvar Rascunho' }}
            }
          </button>
        </div>
      </form>
    </div>
  `,
  styles: `
    .post-form-page {
      padding: 2rem;
      max-width: 1400px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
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
        margin: 0;
        font-size: 1.75rem;
        color: #1a1a2e;
      }
    }

    .btn-publish {
      padding: 0.75rem 1.5rem;
      background: #28a745;
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 500;
      cursor: pointer;

      &:hover:not(:disabled) {
        background: #218838;
      }

      &:disabled {
        opacity: 0.7;
      }
    }

    .form-layout {
      display: grid;
      grid-template-columns: 1fr 350px;
      gap: 2rem;

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }

    .form-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      margin-bottom: 1.5rem;

      h3 {
        margin: 0 0 1rem;
        font-size: 1rem;
        color: #1a1a2e;
        padding-bottom: 0.75rem;
        border-bottom: 1px solid #f0f0f0;
        display: flex;
        align-items: center;
        gap: 0.5rem;

        .material-symbols-outlined {
          font-size: 1.25rem;
          color: #667eea;
        }
      }
    }

    .form-group {
      margin-bottom: 1.25rem;

      &:last-child {
        margin-bottom: 0;
      }

      label {
        display: block;
        margin-bottom: 0.5rem;
        font-weight: 500;
        color: #333;
      }

      input, textarea {
        width: 100%;
        padding: 0.75rem;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        font-size: 0.95rem;
        font-family: inherit;
        box-sizing: border-box;

        &:focus {
          outline: none;
          border-color: #667eea;
        }
      }

      textarea {
        resize: vertical;
        min-height: 100px;
      }

      small {
        display: block;
        margin-top: 0.5rem;
        color: #888;
        font-size: 0.8rem;
      }

      .error {
        display: block;
        color: #dc3545;
        font-size: 0.85rem;
        margin-top: 0.5rem;
      }
    }

    .content-editor {
      .markdown-hint {
        font-size: 0.75rem;
        font-weight: normal;
        color: #888;
        margin-left: 0.5rem;
      }
    }

    .editor-tabs {
      display: flex;
      gap: 0;
      border: 1px solid #e0e0e0;
      border-bottom: none;
      border-radius: 8px 8px 0 0;
      overflow: hidden;
      background: #f8f9fa;

      .tab {
        flex: 1;
        padding: 0.75rem 1rem;
        border: none;
        background: transparent;
        font-size: 0.9rem;
        cursor: pointer;
        color: #666;
        transition: all 0.2s;

        &:hover:not(.active) {
          background: #e9ecef;
        }

        &.active {
          background: white;
          color: #333;
          font-weight: 500;
          border-bottom: 2px solid #667eea;
        }
      }
    }

    .editor-container {
      border: 1px solid #e0e0e0;
      border-radius: 0 0 8px 8px;
      overflow: hidden;

      textarea {
        border: none;
        border-radius: 0;
        min-height: 400px;
        font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
        font-size: 0.9rem;
        line-height: 1.6;

        &:focus {
          border: none;
          box-shadow: inset 0 0 0 2px rgba(102, 126, 234, 0.2);
        }
      }

      .preview-container {
        min-height: 400px;
        padding: 1.5rem;
        background: white;
        overflow: auto;

        .preview-empty {
          color: #888;
          font-style: italic;
        }
      }
    }

    .markdown-body {
      font-size: 1rem;
      line-height: 1.7;
      color: #333;

      h1, h2, h3, h4, h5, h6 {
        margin-top: 1.5em;
        margin-bottom: 0.5em;
        font-weight: 600;
        color: #1a1a2e;
      }

      h1 { font-size: 2em; border-bottom: 1px solid #eee; padding-bottom: 0.3em; }
      h2 { font-size: 1.5em; border-bottom: 1px solid #eee; padding-bottom: 0.3em; }
      h3 { font-size: 1.25em; }

      p { margin: 0 0 1em; }

      a {
        color: #667eea;
        text-decoration: none;
        &:hover { text-decoration: underline; }
      }

      ul, ol {
        padding-left: 2em;
        margin: 0 0 1em;
      }

      li { margin-bottom: 0.25em; }

      blockquote {
        margin: 0 0 1em;
        padding: 0.5em 1em;
        border-left: 4px solid #667eea;
        background: #f8f9fa;
        color: #666;
      }

      code {
        font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
        font-size: 0.875em;
        background: #f6f8fa;
        padding: 0.2em 0.4em;
        border-radius: 4px;
      }

      pre {
        margin: 0 0 1em;
        padding: 1em;
        background: #1e1e1e;
        border-radius: 8px;
        overflow-x: auto;

        code {
          background: none;
          padding: 0;
          color: #d4d4d4;
        }
      }

      img {
        max-width: 100%;
        border-radius: 8px;
      }

      table {
        width: 100%;
        border-collapse: collapse;
        margin: 0 0 1em;

        th, td {
          border: 1px solid #e0e0e0;
          padding: 0.5em 1em;
          text-align: left;
        }

        th {
          background: #f8f9fa;
          font-weight: 600;
        }
      }

      hr {
        border: none;
        border-top: 1px solid #e0e0e0;
        margin: 2em 0;
      }
    }

    .image-dropzone {
      border: 2px dashed #e0e0e0;
      border-radius: 12px;
      padding: 2rem;
      text-align: center;
      cursor: pointer;
      transition: all 0.2s;
      position: relative;
      min-height: 200px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fafafa;

      &:hover {
        border-color: #667eea;
        background: #f8f9ff;
      }

      &.dragover {
        border-color: #667eea;
        background: #f0f4ff;
        border-style: solid;
      }

      &.has-image {
        padding: 0;
        border-style: solid;
        border-color: #e0e0e0;
        min-height: auto;
        max-height: 400px;
        overflow: hidden;

        &:hover {
          border-color: #667eea;
        }
      }

      .dropzone-content {
        .icon {
          font-size: 3rem;
          display: block;
          margin-bottom: 0.75rem;
          color: #667eea;
        }

        p {
          margin: 0 0 0.25rem;
          color: #333;
          font-weight: 500;
        }

        small {
          color: #888;
          font-size: 0.8rem;
        }
      }

      .image-preview {
        width: 100%;
        max-height: 400px;
        object-fit: contain;
        border-radius: 10px;
        background: #f8f9fa;
      }

      .remove-image {
        position: absolute;
        top: 12px;
        right: 12px;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: none;
        background: rgba(0, 0, 0, 0.6);
        color: white;
        font-size: 14px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s;

        .material-symbols-outlined {
          font-size: 18px;
        }

        &:hover {
          background: rgba(220, 53, 69, 0.9);
        }
      }
    }

    .file-info {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-top: 0.75rem;
      color: #28a745;
      font-size: 0.85rem;

      .material-symbols-outlined {
        font-size: 16px;
      }
    }

    .slug-input {
      display: flex;
      align-items: center;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      overflow: hidden;

      &:focus-within {
        border-color: #667eea;
      }

      .slug-prefix {
        padding: 0.75rem;
        background: #f8f9fa;
        color: #666;
        border-right: 1px solid #e0e0e0;
      }

      input {
        border: none;
        border-radius: 0;

        &:focus {
          border: none;
        }
      }
    }

    .status-select {
      width: 100%;
      padding: 0.75rem 1rem;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      font-size: 1rem;
      background: white;
      cursor: pointer;
      appearance: none;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
      background-repeat: no-repeat;
      background-position: right 1rem center;

      &:focus {
        outline: none;
        border-color: #667eea;
        box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
      }
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 1rem;
      margin-top: 2rem;
      padding-top: 2rem;
      border-top: 1px solid #f0f0f0;

      .alert-error {
        flex: 1;
        padding: 0.75rem 1rem;
        background: #fee;
        color: #dc3545;
        border-radius: 8px;
      }

      .btn-cancel {
        padding: 0.75rem 1.5rem;
        background: #f0f0f0;
        color: #333;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        text-decoration: none;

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

    /* Produtos Vinculados - Área Principal */
    .products-card {
      h3 {
        display: flex;
        align-items: center;
        gap: 0.5rem;

        .material-symbols-outlined {
          font-size: 1.25rem;
        }
      }
    }

    .linked-products {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .linked-product {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.75rem;
      background: #f8f9fa;
      border-radius: 10px;
      border: 1px solid #e0e0e0;
      transition: all 0.2s;

      &:hover {
        border-color: #667eea;
        box-shadow: 0 2px 8px rgba(102, 126, 234, 0.1);
      }

      &.featured {
        border-color: #ffc107;
        background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
      }

      .product-image {
        width: 50px;
        height: 50px;
        border-radius: 8px;
        overflow: hidden;
        background: #e0e0e0;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .no-image {
          font-size: 1.5rem;
          color: #888;
        }
      }

      .product-info {
        flex: 1;
        min-width: 0;

        .product-name {
          display: block;
          font-size: 0.9rem;
          font-weight: 500;
          color: #333;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-bottom: 0.25rem;
        }

        .featured-badge {
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
          font-size: 0.7rem;
          color: #856404;
          background: #fff3cd;
          padding: 0.15rem 0.5rem;
          border-radius: 4px;
          margin-right: 0.5rem;

          .material-symbols-outlined {
            font-size: 12px;
          }
        }

        .product-position {
          font-size: 0.75rem;
          color: #888;
        }
      }

      .product-actions {
        display: flex;
        gap: 0.5rem;

        button {
          width: 32px;
          height: 32px;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s;

          .material-symbols-outlined {
            font-size: 18px;
          }
        }

        .btn-edit-small {
          background: #e3f2fd;
          color: #1976d2;
          &:hover { background: #bbdefb; }
        }

        .btn-remove-small {
          background: #ffebee;
          color: #d32f2f;
          &:hover { background: #ffcdd2; }
        }
      }
    }

    .no-products {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
      color: #888;
      font-size: 0.9rem;
      text-align: center;
      padding: 2rem;
      background: #f8f9fa;
      border-radius: 10px;
      margin-bottom: 1.5rem;
      border: 1px dashed #e0e0e0;

      .material-symbols-outlined {
        font-size: 2.5rem;
        color: #ccc;
      }

      p {
        margin: 0;
      }
    }

    .add-product-section {
      .product-search {
        position: relative;

        .search-icon {
          position: absolute;
          left: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          color: #888;
          font-size: 20px;
        }

        input {
          width: 100%;
          padding: 0.75rem 2.5rem 0.75rem 2.5rem;
          border: 1px solid #e0e0e0;
          border-radius: 8px;
          font-size: 0.95rem;
          box-sizing: border-box;

          &:focus {
            outline: none;
            border-color: #667eea;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
          }
        }

        .searching-spinner {
          position: absolute;
          right: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          width: 18px;
          height: 18px;
          border: 2px solid #e0e0e0;
          border-top-color: #667eea;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
      }

      .search-results {
        margin-top: 0.5rem;
        background: white;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        max-height: 250px;
        overflow-y: auto;
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);

        .search-result {
          padding: 0.75rem 1rem;
          cursor: pointer;
          border-bottom: 1px solid #f0f0f0;
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
          transition: background 0.15s;

          &:last-child { border-bottom: none; }
          &:hover { background: #f8f9ff; }

          .result-name {
            font-size: 0.85rem;
            color: #333;
          }

          .result-brand {
            font-size: 0.75rem;
            color: #888;
          }
        }
      }

      .add-product-form {
        margin-top: 1rem;
        padding: 1.25rem;
        background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
        border-radius: 10px;
        border: 1px solid #e0e0f0;

        h4 {
          margin: 0 0 1rem;
          font-size: 0.95rem;
          color: #333;
          display: flex;
          align-items: center;
          gap: 0.5rem;

          .material-symbols-outlined {
            font-size: 20px;
            color: #667eea;
          }
        }

        .mini-form {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;

          .mini-form-row {
            &:nth-child(3), &:nth-child(4), &:nth-child(5) {
              grid-column: span 2;
            }

            label {
              display: block;
              font-size: 0.85rem;
              color: #555;
              margin-bottom: 0.35rem;
              font-weight: 500;
            }

            input[type="text"],
            input[type="number"],
            textarea {
              width: 100%;
              padding: 0.6rem 0.75rem;
              border: 1px solid #e0e0e0;
              border-radius: 6px;
              font-size: 0.9rem;
              box-sizing: border-box;
              background: white;

              &:focus {
                outline: none;
                border-color: #667eea;
              }
            }

            &.checkbox-row {
              label {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                cursor: pointer;
                padding: 0.5rem;
                background: white;
                border-radius: 6px;
                border: 1px solid #e0e0e0;
                
                input[type="checkbox"] {
                  width: 18px;
                  height: 18px;
                  cursor: pointer;
                }

                .material-symbols-outlined {
                  font-size: 18px;
                  color: #ffc107;
                }
              }
            }
          }

          .mini-form-actions {
            grid-column: span 2;
            display: flex;
            gap: 0.75rem;
            justify-content: flex-end;
            margin-top: 0.5rem;
            padding-top: 1rem;
            border-top: 1px solid #e0e0f0;

            button {
              padding: 0.6rem 1.25rem;
              border: none;
              border-radius: 6px;
              font-size: 0.9rem;
              font-weight: 500;
              cursor: pointer;
              transition: all 0.2s;
            }

            .btn-cancel-small {
              background: white;
              color: #333;
              border: 1px solid #e0e0e0;
              &:hover { background: #f0f0f0; }
            }

            .btn-confirm-small {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              &:hover:not(:disabled) { opacity: 0.9; }
              &:disabled { opacity: 0.7; cursor: not-allowed; }
            }
          }
        }
      }
    }

    // Estilos das categorias
    .categories-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 0.75rem;
      margin-top: 0.5rem;
    }

    .category-checkbox {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.6rem 0.75rem;
      background: white;
      border: 1px solid #e0e0e0;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        border-color: #667eea;
        background: #f8f9ff;
      }

      input[type="checkbox"] {
        width: 18px;
        height: 18px;
        cursor: pointer;
        accent-color: #667eea;
      }

      .category-label {
        flex: 1;
        font-size: 0.9rem;
        color: #333;
        user-select: none;
      }
    }

    .loading-text, .no-data {
      padding: 1.5rem;
      text-align: center;
      color: #888;
      font-size: 0.9rem;
      background: #f8f9ff;
      border-radius: 8px;
      margin-top: 0.5rem;
    }

    @keyframes spin {
      to { transform: translateY(-50%) rotate(360deg); }
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
  `,
})
export class PostFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly adminApi = inject(AdminApiService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly blogSlug = signal<string>('');
  readonly isEditing = signal(false);
  readonly post = signal<PostResponse | null>(null);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly activeTab = signal<'write' | 'preview'>('write');
  readonly contentForPreview = signal('');
  readonly selectedFile = signal<File | null>(null);
  readonly imagePreview = signal<string | null>(null);
  readonly existingImageUrl = signal<string | null>(null);
  readonly isDragOver = signal(false);

  // Produtos vinculados
  readonly postProducts = signal<PostProductResponse[]>([]);
  readonly searchResults = signal<ProductResponse[]>([]);
  readonly productSearchTerm = signal('');
  readonly searchingProducts = signal(false);
  readonly selectedProductToAdd = signal<ProductResponse | null>(null);
  readonly addingProduct = signal(false);
  readonly editingPostProduct = signal<PostProductResponse | null>(null);

  // Categorias
  readonly categories = signal<CategoryResponse[]>([]);
  readonly selectedCategoryIds = signal<string[]>([]);
  readonly loadingCategories = signal(false);

  // Campos para adicionar/editar produto
  newProductPosition = 0;
  newProductFeatured = false;
  newProductCustomTitle = '';
  newProductCustomDescription = '';

  private readonly searchSubject = new Subject<string>();

  readonly form: FormGroup = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(3)]],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
    content: ['', Validators.required],
    excerpt: [''],
    status: ['DRAFT'],
    publishedAt: [''],
    metaTitle: [''],
    metaDescription: [''],
    metaKeywords: [''],
    featuredImageId: [''],
  });

  readonly renderedPreview = computed<SafeHtml>(() => {
    const content = this.contentForPreview();
    if (!content) return '';
    const html = marked.parse(content, { async: false }) as string;
    return this.sanitizer.bypassSecurityTrustHtml(html);
  });

  ngOnInit(): void {
    // Atualiza o signal quando o conteúdo do formulário muda
    this.form.get('content')?.valueChanges.subscribe((value) => {
      this.contentForPreview.set(value || '');
    });

    // Configura busca de produtos com debounce
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap((term) => {
        if (!term || term.length < 2) {
          this.searchingProducts.set(false);
          return of([]);
        }
        this.searchingProducts.set(true);
        return this.adminApi.getProducts(this.blogSlug(), 0, 10, false, term);
      })
    ).subscribe({
      next: (response) => {
        this.searchingProducts.set(false);
        // Filtrar produtos já adicionados
        const addedIds = this.postProducts().map(p => p.productId);
        const results = 'content' in response ? response.content : response;
        this.searchResults.set((results as ProductResponse[]).filter(p => !addedIds.includes(p.id)));
      },
      error: () => {
        this.searchingProducts.set(false);
        this.searchResults.set([]);
      }
    });

    this.route.params.subscribe((params) => {
      const blogSlugParam = params['blogSlug'];
      if (blogSlugParam) {
        this.blogSlug.set(blogSlugParam);
        // Carregar categorias ao entrar na página
        this.loadCategories(blogSlugParam);
      }
      
      if (params['postSlug']) {
        this.isEditing.set(true);
        this.loadPost(this.blogSlug(), params['postSlug']);
      }
    });
  }

  loadCategories(blogSlug: string): void {
    this.loadingCategories.set(true);
    this.adminApi.getCategories(blogSlug, { forPosts: true }).subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loadingCategories.set(false);
      },
      error: () => {
        this.categories.set([]);
        this.loadingCategories.set(false);
      }
    });
  }

  toggleCategory(categoryId: string): void {
    const currentSelected = this.selectedCategoryIds();
    const index = currentSelected.indexOf(categoryId);
    
    if (index === -1) {
      // Adicionar categoria
      this.selectedCategoryIds.set([...currentSelected, categoryId]);
    } else {
      // Remover categoria
      this.selectedCategoryIds.set(currentSelected.filter(id => id !== categoryId));
    }
  }

  loadPost(blogSlug: string, postSlug: string): void {
    this.adminApi.getPost(blogSlug, postSlug).subscribe({
      next: (post) => {
        this.post.set(post);
        this.contentForPreview.set(post.content || '');
        
        // Se o post já tem uma imagem, mostrar a URL existente
        if (post.featuredImageId) {
          this.existingImageUrl.set(`${environment.apiUrl}/api/v1/files/${post.featuredImageId}/download`);
        }
        
        // Carregar categorias existentes do post
        if (post.categories && post.categories.length > 0) {
          this.selectedCategoryIds.set(post.categories.map(cat => cat.id));
        }
        
        this.form.patchValue({
          title: post.title,
          slug: post.slug,
          content: post.content,
          excerpt: post.excerpt || '',
          status: post.status || 'DRAFT',
          publishedAt: post.publishedAt ? this.formatDateForInput(post.publishedAt) : '',
          metaTitle: post.seoMetadata?.['title'] || '',
          metaDescription: post.seoMetadata?.['description'] || '',
          metaKeywords: Array.isArray(post.seoMetadata?.['keywords']) 
            ? post.seoMetadata['keywords'].join(', ') 
            : (post.seoMetadata?.['keywords'] || ''),
          featuredImageId: post.featuredImageId || '',
        });

        // Carregar produtos vinculados ao post
        this.loadPostProducts(blogSlug, postSlug);
      },
      error: () => {
        this.router.navigate(['/admin/blogs', this.blogSlug()]);
      },
    });
  }

  loadPostProducts(blogSlug: string, postSlug: string): void {
    this.adminApi.getPostProducts(blogSlug, postSlug).subscribe({
      next: (products) => {
        this.postProducts.set(products);
      },
      error: () => {
        this.postProducts.set([]);
      }
    });
  }

  isFieldInvalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && control.touched;
  }

  generateSlug(): void {
    if (!this.isEditing() || !this.form.get('slug')?.value) {
      const title = this.form.get('title')?.value || '';
      const slug = title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
      this.form.patchValue({ slug });
    }
  }

  formatDateForInput(date: string): string {
    // Converte UTC para local para exibição no input datetime-local
    const d = new Date(date);
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
  }

  // Converte a data do input datetime-local (que é local) para UTC ISO string
  formatDateForServer(localDateString: string): string {
    // O input datetime-local retorna "2026-01-13T18:40" sem timezone
    // new Date() interpreta isso como LOCAL, então precisamos apenas converter para ISO
    return new Date(localDateString).toISOString();
  }

  getStatusLabel(status?: string): string {
    const labels: Record<string, string> = {
      DRAFT: 'Rascunho',
      PUBLISHED: 'Publicado',
      SCHEDULED: 'Agendado',
      ARCHIVED: 'Arquivado',
    };
    return status ? labels[status] || status : '';
  }

  publish(): void {
    const post = this.post();
    if (!post) return;

    if (confirm('Publicar este post agora?')) {
      this.saving.set(true);
      this.adminApi.publishPost(post.blogSlug, post.slug).subscribe({
        next: () => {
          this.router.navigate(['/admin/blogs', this.blogSlug()]);
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(err.error?.message || 'Erro ao publicar post');
        },
      });
    }
  }

  // Métodos de manipulação de imagem
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.handleFile(files[0]);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.handleFile(input.files[0]);
    }
  }

  handleFile(file: File): void {
    // Validar tipo de arquivo
    if (!file.type.startsWith('image/')) {
      this.error.set('Por favor, selecione apenas arquivos de imagem.');
      return;
    }

    // Validar tamanho (20MB)
    if (file.size > 20 * 1024 * 1024) {
      this.error.set('A imagem deve ter no máximo 20MB.');
      return;
    }

    this.selectedFile.set(file);
    this.existingImageUrl.set(null);
    this.form.patchValue({ featuredImageId: '' });

    // Criar preview local
    const reader = new FileReader();
    reader.onload = (e) => {
      this.imagePreview.set(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  }

  removeImage(event: Event): void {
    event.stopPropagation();
    this.selectedFile.set(null);
    this.imagePreview.set(null);
    this.existingImageUrl.set(null);
    this.form.patchValue({ featuredImageId: '' });
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    // Se há uma nova imagem para upload, fazer primeiro
    if (this.selectedFile()) {
      this.adminApi.uploadFile(this.selectedFile()!).subscribe({
        next: (fileResponse) => {
          this.form.patchValue({ featuredImageId: fileResponse.fileId });
          this.savePost();
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(err.error?.message || 'Erro ao fazer upload da imagem');
        },
      });
    } else {
      this.savePost();
    }
  }

  private savePost(): void {
    const formValue = this.form.value;
    const seoMetadata: Record<string, unknown> = {};
    if (formValue.metaTitle) seoMetadata['title'] = formValue.metaTitle;
    if (formValue.metaDescription) seoMetadata['description'] = formValue.metaDescription;
    if (formValue.metaKeywords) {
      seoMetadata['keywords'] = formValue.metaKeywords
        .split(',')
        .map((k: string) => k.trim())
        .filter((k: string) => k.length > 0);
    }

    if (this.isEditing()) {
      const request: UpdatePostRequest = {
        title: formValue.title,
        slug: formValue.slug,
        content: formValue.content,
        excerpt: formValue.excerpt || undefined,
        status: formValue.status,
        publishedAt: formValue.publishedAt ? this.formatDateForServer(formValue.publishedAt) : undefined,
        seoMetadata: Object.keys(seoMetadata).length > 0 ? seoMetadata : undefined,
        featuredImageId: formValue.featuredImageId || undefined,
        categoryIds: this.selectedCategoryIds().length > 0 ? this.selectedCategoryIds() : undefined,
      };

      this.adminApi.updatePost(this.post()!.blogSlug, this.post()!.slug, request).subscribe({
        next: () => {
          this.router.navigate(['/admin/blogs', this.blogSlug()]);
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(err.error?.message || 'Erro ao atualizar post');
        },
      });
    } else {
      const request: CreatePostRequest = {
        title: formValue.title,
        slug: formValue.slug,
        content: formValue.content,
        excerpt: formValue.excerpt || undefined,
        publishedAt: formValue.publishedAt ? this.formatDateForServer(formValue.publishedAt) : undefined,
        seoMetadata: Object.keys(seoMetadata).length > 0 ? seoMetadata : undefined,
        featuredImageId: formValue.featuredImageId || undefined,
        categoryIds: this.selectedCategoryIds().length > 0 ? this.selectedCategoryIds() : undefined,
      };

      this.adminApi.createPost(this.blogSlug(), request).subscribe({
        next: () => {
          this.router.navigate(['/admin/blogs', this.blogSlug()]);
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(err.error?.message || 'Erro ao criar post');
        },
      });
    }
  }

  // ========== Métodos de produtos vinculados ==========
  
  getProductImageUrl(product: PostProductResponse): string {
    if (product.imageId) {
      return `${environment.apiUrl}/api/v1/files/${product.imageId}/download`;
    }
    return product.imageUrl || '';
  }

  onProductSearch(event: Event): void {
    const term = (event.target as HTMLInputElement).value;
    this.productSearchTerm.set(term);
    this.searchSubject.next(term);
  }

  selectProductToAdd(product: ProductResponse): void {
    this.selectedProductToAdd.set(product);
    this.searchResults.set([]);
    this.productSearchTerm.set('');
    this.newProductPosition = this.postProducts().length;
    this.newProductFeatured = false;
    this.newProductCustomTitle = '';
    this.newProductCustomDescription = '';
  }

  cancelAddProduct(): void {
    this.selectedProductToAdd.set(null);
    this.newProductPosition = 0;
    this.newProductFeatured = false;
    this.newProductCustomTitle = '';
    this.newProductCustomDescription = '';
  }

  confirmAddProduct(): void {
    const product = this.selectedProductToAdd();
    const post = this.post();
    if (!product || !post) return;

    this.addingProduct.set(true);
    const request: AddProductToPostRequest = {
      productId: product.id,
      position: this.newProductPosition,
      featured: this.newProductFeatured,
      customTitle: this.newProductCustomTitle || undefined,
      customDescription: this.newProductCustomDescription || undefined,
    };

    this.adminApi.addProductToPost(post.blogSlug, post.slug, request).subscribe({
      next: () => {
        this.addingProduct.set(false);
        this.cancelAddProduct();
        this.loadPostProducts(post.blogSlug, post.slug);
      },
      error: (err) => {
        this.addingProduct.set(false);
        this.error.set(err.error?.message || 'Erro ao adicionar produto');
      }
    });
  }

  editPostProduct(pp: PostProductResponse): void {
    // Para simplicidade, vamos abrir um prompt para editar
    const newPosition = prompt('Posição:', String(pp.position));
    if (newPosition === null) return;

    const featured = confirm('Marcar como destaque?');
    const customTitle = prompt('Título personalizado (vazio para usar padrão):', pp.customTitle || '');
    const customDescription = prompt('Descrição personalizada (vazio para usar padrão):', pp.customDescription || '');

    const post = this.post();
    if (!post) return;

    const request: AddProductToPostRequest = {
      productId: pp.productId,
      position: parseInt(newPosition, 10) || 0,
      featured: featured,
      customTitle: customTitle || undefined,
      customDescription: customDescription || undefined,
    };

    this.adminApi.updatePostProduct(post.blogSlug, post.slug, pp.productId, request).subscribe({
      next: () => {
        this.loadPostProducts(post.blogSlug, post.slug);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Erro ao atualizar produto');
      }
    });
  }

  removePostProduct(pp: PostProductResponse): void {
    if (!confirm(`Remover "${pp.name}" deste post?`)) return;

    const post = this.post();
    if (!post) return;

    this.adminApi.removeProductFromPost(post.blogSlug, post.slug, pp.productId).subscribe({
      next: () => {
        this.loadPostProducts(post.blogSlug, post.slug);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Erro ao remover produto');
      }
    });
  }
}
