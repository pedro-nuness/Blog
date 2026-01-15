import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AdminApiService } from '../../../../core/services';
import { 
  ProductResponse, 
  BlogResponse, 
  PageResponse, 
  CreateProductRequest, 
  UpdateProductRequest,
  StoreResponse,
  ProductLinkResponse,
  CreateProductLinkRequest,
  UpdateProductLinkRequest,
  CategoryResponse
} from '../../../../core/models';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, CurrencyPipe, RouterLink],
  template: `
    <div class="products-page">
      <header class="page-header">
        <div>
          <h1>Produtos</h1>
          <p>Gerencie os produtos de afiliado</p>
        </div>
        <div class="header-actions">
          @if (selectedBlog()) {
            <a [routerLink]="['/admin/blogs', selectedBlog()!.slug, 'categories']" class="btn-secondary">
              <span class="material-symbols-outlined">category</span> Categorias
            </a>
            <button (click)="openModal()" class="btn-primary">
              <span class="material-symbols-outlined">add</span> Novo Produto
            </button>
          } @else {
            <button class="btn-secondary" disabled title="Selecione um blog primeiro">
              <span class="material-symbols-outlined">category</span> Categorias
            </button>
            <button class="btn-primary" disabled title="Selecione um blog primeiro">
              <span class="material-symbols-outlined">add</span> Novo Produto
            </button>
          }
        </div>
      </header>

      <!-- Seletor de Blog -->
      <div class="blog-selector-card">
        <label for="blogSelect">Selecione o Blog:</label>
        @if (loadingBlogs()) {
          <div class="loading-inline">Carregando blogs...</div>
        } @else {
          <select 
            id="blogSelect" 
            [ngModel]="selectedBlogSlug()"
            (ngModelChange)="onBlogChange($event)"
            class="blog-select"
          >
            <option value="">-- Selecione um blog --</option>
            @for (blog of blogs(); track blog.id) {
              <option [value]="blog.slug">{{ blog.name }}</option>
            }
          </select>
        }
      </div>

      @if (!selectedBlog()) {
        <div class="empty-blog-state">
          <span class="icon material-symbols-outlined">shopping_bag</span>
          <h2>Selecione um Blog</h2>
          <p>Escolha um blog acima para gerenciar seus produtos.</p>
        </div>
      } @else if (loading()) {
        <div class="loading">
          <div class="spinner"></div>
          <p>Carregando produtos...</p>
        </div>
      } @else {
        <div class="products-grid">
          @for (product of products(); track product.id) {
            <div class="product-card" [class.inactive]="!product.active">
              <div class="product-image">
                @if (product.imageUrl || product.imageId) {
                  <img [src]="getImageUrl(product)" [alt]="product.name" />
                } @else {
                  <div class="no-image"><span class="material-symbols-outlined">inventory_2</span></div>
                }
                @if (!product.active) {
                  <span class="inactive-badge">Inativo</span>
                }
              </div>
              <div class="product-info">
                <h3>{{ product.name }}</h3>
                @if (product.brand) {
                  <span class="brand">{{ product.brand }}</span>
                }
                
                <!-- Categorias do Produto -->
                @if (product.categories && product.categories.length > 0) {
                  <div class="product-categories">
                    @for (cat of product.categories; track cat.id) {
                      <span class="product-category-tag">{{ cat.name }}</span>
                    }
                  </div>
                }
                
                <!-- Links de Lojas -->
                @if (product.links && product.links.length > 0) {
                  <div class="store-links">
                    @for (link of product.links; track link.id) {
                      <div class="store-link" [style.border-left-color]="link.store.color">
                        <span class="store-name">{{ link.store.name }}</span>
                        @if (link.price) {
                          <div class="link-price">
                            @if (link.originalPrice && link.originalPrice > link.price) {
                              <span class="original">{{ link.originalPrice | currency:(link.currency || 'BRL') }}</span>
                            }
                            <span class="current" [class.best]="link.isBestPrice">
                              {{ link.price | currency:(link.currency || 'BRL') }}
                              @if (link.isBestPrice) { <span class="material-symbols-outlined">star</span> }
                            </span>
                          </div>
                        }
                        <span class="clicks">{{ link.clickCount }} cliques</span>
                      </div>
                    }
                  </div>
                } @else {
                  <div class="no-links">Nenhum link de loja</div>
                }
                
                @if (product.rating) {
                  <div class="rating">
                    <span class="material-symbols-outlined">star</span> {{ product.rating.toFixed(1) }}
                    @if (product.reviewCount) {
                      <span class="review-count">({{ product.reviewCount }})</span>
                    }
                  </div>
                }
              </div>
              <div class="product-actions">
                <button (click)="editProduct(product)" class="btn-edit" title="Editar"><span class="material-symbols-outlined">edit</span></button>
                <button (click)="manageLinks(product)" class="btn-links" title="Gerenciar Links"><span class="material-symbols-outlined">link</span></button>
                <button (click)="toggleActive(product)" class="btn-toggle" [title]="product.active ? 'Desativar' : 'Ativar'">
                  <span class="material-symbols-outlined">{{ product.active ? 'toggle_on' : 'toggle_off' }}</span>
                </button>
                <button (click)="deleteProduct(product)" class="btn-delete" title="Excluir"><span class="material-symbols-outlined">delete</span></button>
              </div>
            </div>
          } @empty {
            <div class="empty-state">
              <span class="icon material-symbols-outlined">shopping_bag</span>
              <h2>Nenhum produto cadastrado</h2>
              <p>Crie seu primeiro produto de afiliado para começar.</p>
              <button (click)="openModal()" class="btn-primary">Criar Produto</button>
            </div>
          }
        </div>

        @if (pagination() && pagination()!.totalPages > 1) {
          <div class="pagination">
            <button 
              (click)="loadProducts(currentPage() - 1)" 
              [disabled]="pagination()!.first"
            >
              ← Anterior
            </button>
            <span>Página {{ currentPage() + 1 }} de {{ pagination()!.totalPages }}</span>
            <button 
              (click)="loadProducts(currentPage() + 1)" 
              [disabled]="pagination()!.last"
            >
              Próxima →
            </button>
          </div>
        }
      }

      <!-- Modal de Produto -->
      @if (showModal()) {
        <div class="modal-overlay" (click)="closeModal()">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>{{ editingProduct() ? 'Editar Produto' : 'Novo Produto' }}</h2>
              <button (click)="closeModal()" class="close-btn">✕</button>
            </div>
            <form [formGroup]="form" (ngSubmit)="onSubmit()">
              <div class="modal-body">
                <div class="form-row">
                  <div class="form-group">
                    <label for="name">Nome *</label>
                    <input type="text" id="name" formControlName="name" placeholder="Nome do produto" />
                  </div>
                  <div class="form-group">
                    <label for="brand">Marca</label>
                    <input type="text" id="brand" formControlName="brand" placeholder="Marca" />
                  </div>
                </div>

                <div class="form-group">
                  <label for="description">Descrição</label>
                  <textarea id="description" formControlName="description" rows="3" placeholder="Descrição do produto"></textarea>
                </div>

                <div class="form-group">
                  <label>Imagem do Produto</label>
                  <div class="image-upload-area">
                    @if (imagePreview() || editingProduct()?.imageId) {
                      <div class="image-preview">
                        <img [src]="imagePreview() || getImageUrl(editingProduct()!)" alt="Preview" />
                        <button type="button" (click)="removeImage()" class="remove-image">✕</button>
                      </div>
                    } @else {
                      <div class="upload-placeholder" (click)="imageInput.click()">
                        <span class="icon material-symbols-outlined">photo_camera</span>
                        <span>Clique para selecionar uma imagem</span>
                      </div>
                    }
                    <input 
                      #imageInput
                      type="file" 
                      accept="image/*" 
                      (change)="onImageSelected($event)" 
                      style="display: none"
                    />
                    @if (uploadingImage()) {
                      <div class="upload-progress">Enviando imagem...</div>
                    }
                  </div>
                  <div class="form-hint">Ou insira uma URL:</div>
                  <input type="url" id="imageUrl" formControlName="imageUrl" placeholder="https://..." />
                </div>

                <div class="form-row">
                  <div class="form-group">
                    <label for="rating">Avaliação</label>
                    <input type="number" id="rating" formControlName="rating" step="0.1" min="0" max="5" placeholder="4.5" />
                  </div>
                  <div class="form-group">
                    <label for="reviewCount">Nº Avaliações</label>
                    <input type="number" id="reviewCount" formControlName="reviewCount" min="0" placeholder="0" />
                  </div>
                </div>

                <!-- Categorias -->
                <div class="form-group">
                  <div class="categories-header">
                    <label>Categorias</label>
                    <a [routerLink]="['/admin/blogs', selectedBlog()?.slug, 'categories']" class="manage-categories-link">
                      <span class="material-symbols-outlined">settings</span> Gerenciar
                    </a>
                  </div>
                  <div class="categories-selection">
                    @if (loadingCategories()) {
                      <div class="loading-inline">Carregando categorias...</div>
                    } @else if (categories().length === 0) {
                      <div class="no-categories">
                        <span>Nenhuma categoria cadastrada.</span>
                        <a [routerLink]="['/admin/blogs', selectedBlog()?.slug, 'categories']" class="create-category-link">Criar categorias</a>
                      </div>
                    } @else {
                      <div class="category-chips">
                        @for (category of categories(); track category.id) {
                          <button 
                            type="button"
                            class="category-chip"
                            [class.selected]="selectedCategoryIds().has(category.id)"
                            [style.--cat-color]="category.color || '#667eea'"
                            (click)="toggleCategory(category.id)"
                          >
                            @if (category.icon) {
                              <span class="cat-icon material-symbols-outlined">{{ category.icon }}</span>
                            }
                            {{ category.name }}
                            @if (selectedCategoryIds().has(category.id)) {
                              <span class="check material-symbols-outlined">check</span>
                            }
                          </button>
                        }
                      </div>
                    }
                  </div>
                </div>

                @if (error()) {
                  <div class="alert-error">{{ error() }}</div>
                }
              </div>
              <div class="modal-footer">
                <button type="button" (click)="closeModal()" class="btn-secondary">Cancelar</button>
                <button type="submit" [disabled]="form.invalid || saving()" class="btn-primary">
                  {{ saving() ? 'Salvando...' : (editingProduct() ? 'Atualizar' : 'Criar') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Modal de Links -->
      @if (showLinksModal()) {
        <div class="modal-overlay" (click)="closeLinksModal()">
          <div class="modal modal-large" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2><span class="material-symbols-outlined">link</span> Links de Afiliado - {{ linkProduct()?.name }}</h2>
              <button (click)="closeLinksModal()" class="close-btn">✕</button>
            </div>
            <div class="modal-body">
              <!-- Lista de Links Existentes -->
              <div class="existing-links">
                <h3>Links Cadastrados</h3>
                @if (linkProduct()?.links?.length) {
                  <div class="links-list">
                    @for (link of linkProduct()!.links; track link.id) {
                      <div class="link-item">
                        <div class="link-store" [style.border-left-color]="link.store.color">
                          <strong>{{ link.store.name }}</strong>
                          @if (link.isBestPrice) {
                            <span class="best-price-badge"><span class="material-symbols-outlined">star</span> Melhor Preço</span>
                          }
                        </div>
                        <div class="link-details">
                          <div class="link-url">{{ link.affiliateUrl }}</div>
                          @if (link.price) {
                            <div class="link-prices">
                              @if (link.originalPrice) {
                                <span class="original">{{ link.originalPrice | currency:(link.currency || 'BRL') }}</span>
                              }
                              <span class="current">{{ link.price | currency:(link.currency || 'BRL') }}</span>
                            </div>
                          }
                          <div class="link-stats">
                            <span>{{ link.clickCount }} cliques</span>
                            <span [class.active]="link.active" [class.inactive]="!link.active">
                              <span class="material-symbols-outlined">{{ link.active ? 'check_circle' : 'cancel' }}</span> {{ link.active ? 'Ativo' : 'Inativo' }}
                            </span>
                          </div>
                        </div>
                        <div class="link-actions">
                          <button (click)="editLink(link)" class="btn-sm btn-edit"><span class="material-symbols-outlined">edit</span></button>
                          <button (click)="deleteLink(link)" class="btn-sm btn-delete"><span class="material-symbols-outlined">delete</span></button>
                        </div>
                      </div>
                    }
                  </div>
                } @else {
                  <p class="no-links-msg">Nenhum link cadastrado para este produto.</p>
                }
              </div>

              <!-- Formulário de Novo Link -->
              <div class="new-link-section">
                <h3>{{ editingLink() ? 'Editar Link' : 'Adicionar Novo Link' }}</h3>
                <form [formGroup]="linkForm" (ngSubmit)="onSubmitLink()">
                  <div class="form-row">
                    <div class="form-group">
                      <label for="storeId">Loja *</label>
                      <select id="storeId" formControlName="storeId">
                        <option value="">Selecione uma loja</option>
                        @for (store of stores(); track store.id) {
                          <option [value]="store.id">{{ store.name }}</option>
                        }
                      </select>
                    </div>
                  </div>
                  <div class="form-group">
                    <label for="linkAffiliateUrl">URL de Afiliado *</label>
                    <input type="url" id="linkAffiliateUrl" formControlName="affiliateUrl" placeholder="https://..." />
                  </div>
                  <div class="form-row">
                    <div class="form-group">
                      <label for="linkPrice">Preço</label>
                      <input type="number" id="linkPrice" formControlName="price" step="0.01" placeholder="0.00" />
                    </div>
                    <div class="form-group">
                      <label for="linkOriginalPrice">Preço Original</label>
                      <input type="number" id="linkOriginalPrice" formControlName="originalPrice" step="0.01" placeholder="0.00" />
                    </div>
                    <div class="form-group">
                      <label for="linkCurrency">Moeda</label>
                      <select id="linkCurrency" formControlName="currency">
                        <option value="BRL">BRL</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                      </select>
                    </div>
                  </div>
                  <div class="form-row checkboxes">
                    <label class="checkbox-label">
                      <input type="checkbox" formControlName="active" />
                      Ativo
                    </label>
                    <label class="checkbox-label">
                      <input type="checkbox" formControlName="isBestPrice" />
                      <span class="material-symbols-outlined">star</span> Melhor Preço
                    </label>
                  </div>
                  @if (linkError()) {
                    <div class="alert-error">{{ linkError() }}</div>
                  }
                  <div class="form-actions">
                    @if (editingLink()) {
                      <button type="button" (click)="cancelEditLink()" class="btn-secondary">Cancelar</button>
                    }
                    <button type="submit" [disabled]="linkForm.invalid || savingLink()" class="btn-primary">
                      {{ savingLink() ? 'Salvando...' : (editingLink() ? 'Atualizar' : 'Adicionar Link') }}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .products-page {
      padding: 2rem;
      max-width: 1400px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;

      h1 { margin: 0; color: #1a1a2e; }
      p { margin: 0.25rem 0 0; color: #666; }
    }

    .header-actions {
      display: flex;
      gap: 0.75rem;
      align-items: center;
    }

    .btn-primary {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      padding: 0.75rem 1.5rem;
      border-radius: 8px;
      font-weight: 500;
      cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
      text-decoration: none;

      &:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
      }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }

    .btn-secondary {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      background: white;
      color: #333;
      border: 1px solid #e0e0e0;
      padding: 0.75rem 1.5rem;
      border-radius: 8px;
      font-weight: 500;
      cursor: pointer;
      text-decoration: none;
      transition: background 0.2s, border-color 0.2s;

      &:hover {
        background: #f8f8f8;
        border-color: #ccc;
      }
    }

    .blog-selector-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 2rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      display: flex;
      align-items: center;
      gap: 1rem;

      label { font-weight: 500; color: #333; white-space: nowrap; }

      .blog-select {
        flex: 1;
        max-width: 400px;
        padding: 0.75rem 1rem;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        font-size: 1rem;
        background: white;
        cursor: pointer;
        &:focus { outline: none; border-color: #667eea; }
      }
    }

    .empty-blog-state, .empty-state {
      background: white;
      border-radius: 12px;
      padding: 4rem 2rem;
      text-align: center;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);

      .icon { font-size: 4rem; display: block; margin-bottom: 1rem; }
      h2 { margin: 0 0 0.5rem; color: #1a1a2e; }
      p { color: #666; margin: 0 0 1.5rem; }
    }

    .loading {
      text-align: center;
      padding: 4rem;

      .spinner {
        width: 40px;
        height: 40px;
        border: 3px solid #f0f0f0;
        border-top-color: #667eea;
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin: 0 auto 1rem;
      }
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    .products-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 1.5rem;
    }

    .product-card {
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
      transition: transform 0.2s, box-shadow 0.2s;

      &:hover {
        transform: translateY(-4px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
      }

      &.inactive { opacity: 0.7; }

      .product-image {
        position: relative;
        height: 180px;
        background: #f5f5f5;
        display: flex;
        align-items: center;
        justify-content: center;

        img { width: 100%; height: 100%; object-fit: cover; }
        .no-image { font-size: 4rem; color: #ccc; }

        .inactive-badge {
          position: absolute;
          top: 0.5rem;
          right: 0.5rem;
          background: #dc3545;
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 500;
        }
      }

      .product-info {
        padding: 1rem;

        h3 {
          margin: 0 0 0.5rem;
          font-size: 1rem;
          color: #1a1a2e;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .brand {
          display: inline-block;
          background: #f0f0f0;
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
          font-size: 0.75rem;
          color: #666;
          margin-bottom: 0.5rem;
        }

        .product-categories {
          display: flex;
          flex-wrap: wrap;
          gap: 0.25rem;
          margin-bottom: 0.5rem;
        }

        .product-category-tag {
          display: inline-block;
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: white;
          padding: 0.15rem 0.5rem;
          border-radius: 12px;
          font-size: 0.7rem;
          font-weight: 500;
        }
      }

      .store-links {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        margin: 0.75rem 0;
      }

      .store-link {
        background: #f8f9fa;
        padding: 0.5rem;
        border-radius: 6px;
        border-left: 3px solid #ccc;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.8rem;

        .store-name {
          font-weight: 500;
          color: #333;
        }

        .link-price {
          margin-left: auto;
          .original {
            color: #999;
            text-decoration: line-through;
            font-size: 0.7rem;
            margin-right: 0.25rem;
          }
          .current {
            color: #28a745;
            font-weight: 600;
            &.best { color: #f59e0b; }
          }
        }

        .clicks {
          color: #888;
          font-size: 0.7rem;
          width: 100%;
        }
      }

      .no-links {
        color: #999;
        font-size: 0.8rem;
        font-style: italic;
        padding: 0.5rem 0;
      }

      .rating {
        font-size: 0.85rem;
        color: #666;
        margin-top: 0.5rem;
        .review-count { color: #999; font-size: 0.75rem; }
      }

      .product-actions {
        display: flex;
        gap: 0.5rem;
        padding: 1rem;
        padding-top: 0;

        button {
          flex: 1;
          padding: 0.5rem;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .btn-edit { background: #e3f2fd; &:hover { background: #bbdefb; } }
        .btn-links { background: #fff3e0; &:hover { background: #ffe0b2; } }
        .btn-toggle { background: #f3e5f5; &:hover { background: #e1bee7; } }
        .btn-delete { background: #ffebee; &:hover { background: #ffcdd2; } }
      }
    }

    .pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 1rem;
      margin-top: 2rem;
      padding: 1rem;

      button {
        background: white;
        border: 1px solid #e0e0e0;
        padding: 0.5rem 1rem;
        border-radius: 6px;
        cursor: pointer;
        &:disabled { opacity: 0.5; cursor: not-allowed; }
        &:hover:not(:disabled) { background: #f5f5f5; }
      }
    }

    /* Modal Styles */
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

    .modal {
      background: white;
      border-radius: 12px;
      width: 100%;
      max-width: 600px;
      max-height: 90vh;
      overflow: hidden;
      display: flex;
      flex-direction: column;

      &.modal-large {
        max-width: 900px;
      }
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem;
      border-bottom: 1px solid #e0e0e0;

      h2 { margin: 0; font-size: 1.25rem; }

      .close-btn {
        background: none;
        border: none;
        font-size: 1.5rem;
        cursor: pointer;
        color: #666;
        &:hover { color: #333; }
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
      gap: 1rem;
      padding: 1.5rem;
      border-top: 1px solid #e0e0e0;
    }

    .form-group {
      margin-bottom: 1rem;

      label {
        display: block;
        font-weight: 500;
        margin-bottom: 0.5rem;
        color: #333;
      }

      input, textarea, select {
        width: 100%;
        padding: 0.75rem;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        font-size: 1rem;
        &:focus { outline: none; border-color: #667eea; }
      }

      .form-hint {
        font-size: 0.8rem;
        color: #666;
        margin: 0.5rem 0;
      }
    }

    .image-upload-area {
      border: 2px dashed #e0e0e0;
      border-radius: 8px;
      padding: 1rem;
      margin-bottom: 0.5rem;
      transition: border-color 0.2s;

      &:hover { border-color: #667eea; }

      .upload-placeholder {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;
        padding: 2rem;
        cursor: pointer;
        color: #666;

        .icon { font-size: 2rem; }
      }

      .image-preview {
        position: relative;
        display: inline-block;

        img {
          max-width: 200px;
          max-height: 150px;
          border-radius: 8px;
          object-fit: cover;
        }

        .remove-image {
          position: absolute;
          top: -8px;
          right: -8px;
          width: 24px;
          height: 24px;
          background: #dc3545;
          color: white;
          border: none;
          border-radius: 50%;
          cursor: pointer;
          font-size: 12px;
          display: flex;
          align-items: center;
          justify-content: center;

          &:hover { background: #c82333; }
        }
      }

      .upload-progress {
        text-align: center;
        color: #667eea;
        font-size: 0.9rem;
        padding: 1rem;
      }
    }

    .form-row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 1rem;

      &.checkboxes {
        display: flex;
        gap: 1.5rem;
        margin: 1rem 0;
      }
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      cursor: pointer;

      input[type="checkbox"] {
        width: auto;
      }
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 1rem;
      margin-top: 1rem;
    }

    .alert-error {
      background: #fee;
      color: #c00;
      padding: 1rem;
      border-radius: 8px;
      margin-top: 1rem;
    }

    /* Links Modal Styles */
    .existing-links {
      margin-bottom: 2rem;

      h3 {
        margin: 0 0 1rem;
        color: #333;
        font-size: 1rem;
      }
    }

    .links-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .link-item {
      background: #f8f9fa;
      border-radius: 8px;
      padding: 1rem;
      display: flex;
      align-items: flex-start;
      gap: 1rem;

      .link-store {
        border-left: 4px solid #ccc;
        padding-left: 0.75rem;
        min-width: 120px;

        strong { display: block; margin-bottom: 0.25rem; }

        .best-price-badge {
          background: #fef3cd;
          color: #856404;
          padding: 0.125rem 0.5rem;
          border-radius: 4px;
          font-size: 0.7rem;
        }
      }

      .link-details {
        flex: 1;

        .link-url {
          word-break: break-all;
          color: #666;
          font-size: 0.85rem;
          margin-bottom: 0.5rem;
        }

        .link-prices {
          .original {
            color: #999;
            text-decoration: line-through;
            margin-right: 0.5rem;
          }
          .current {
            color: #28a745;
            font-weight: 600;
          }
        }

        .link-stats {
          display: flex;
          gap: 1rem;
          margin-top: 0.5rem;
          font-size: 0.8rem;
          color: #888;

          .active { color: #28a745; }
          .inactive { color: #dc3545; }
        }
      }

      .link-actions {
        display: flex;
        gap: 0.5rem;

        .btn-sm {
          padding: 0.25rem 0.5rem;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }
        .btn-edit { background: #e3f2fd; }
        .btn-delete { background: #ffebee; }
      }
    }

    .no-links-msg {
      color: #999;
      font-style: italic;
    }

    .new-link-section {
      border-top: 1px solid #e0e0e0;
      padding-top: 1.5rem;

      h3 {
        margin: 0 0 1rem;
        color: #333;
        font-size: 1rem;
      }
    }

    /* Category Selection Styles */
    .categories-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;

      label {
        margin-bottom: 0 !important;
      }

      .manage-categories-link {
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        font-size: 0.8rem;
        color: #667eea;
        text-decoration: none;

        .material-symbols-outlined {
          font-size: 1rem;
        }

        &:hover {
          text-decoration: underline;
        }
      }
    }

    .categories-selection {
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      padding: 1rem;
      background: #fafafa;

      .loading-inline {
        color: #666;
        font-size: 0.9rem;
      }

      .no-categories {
        color: #666;
        font-size: 0.9rem;
        display: flex;
        align-items: center;
        gap: 0.5rem;

        .create-category-link {
          color: #667eea;
          text-decoration: none;
          font-weight: 500;

          &:hover {
            text-decoration: underline;
          }
        }
      }
    }

    .category-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .category-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.5rem 0.75rem;
      border-radius: 20px;
      border: 2px solid #e0e0e0;
      background: white;
      cursor: pointer;
      font-size: 0.85rem;
      font-weight: 500;
      color: #555;
      transition: all 0.2s ease;

      &:hover {
        border-color: var(--cat-color, #667eea);
        background: rgba(102, 126, 234, 0.05);
      }

      &.selected {
        border-color: var(--cat-color, #667eea);
        background: var(--cat-color, #667eea);
        color: white;
      }

      .cat-icon {
        font-size: 1rem;
      }

      .check {
        font-size: 0.9rem;
        margin-left: 0.25rem;
      }
    }
  `,
})
export class ProductListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly adminApi = inject(AdminApiService);

  // State signals
  blogs = signal<BlogResponse[]>([]);
  selectedBlog = signal<BlogResponse | null>(null);
  selectedBlogSlug = signal<string>('');
  loadingBlogs = signal(true);
  
  products = signal<ProductResponse[]>([]);
  loading = signal(false);
  pagination = signal<PageResponse<ProductResponse> | null>(null);
  currentPage = signal(0);

  stores = signal<StoreResponse[]>([]);
  categories = signal<CategoryResponse[]>([]);
  loadingCategories = signal(false);
  selectedCategoryIds = signal<Set<string>>(new Set());
  
  // Product Modal
  showModal = signal(false);
  editingProduct = signal<ProductResponse | null>(null);
  saving = signal(false);
  error = signal<string | null>(null);
  
  // Image Upload
  uploadingImage = signal(false);
  imagePreview = signal<string | null>(null);
  uploadedImageId = signal<string | null>(null);

  // Links Modal
  showLinksModal = signal(false);
  linkProduct = signal<ProductResponse | null>(null);
  editingLink = signal<ProductLinkResponse | null>(null);
  savingLink = signal(false);
  linkError = signal<string | null>(null);

  form: FormGroup = this.fb.group({
    name: ['', Validators.required],
    description: [''],
    imageUrl: [''],
    brand: [''],
    rating: [null],
    reviewCount: [null],
  });

  linkForm: FormGroup = this.fb.group({
    storeId: ['', Validators.required],
    affiliateUrl: ['', Validators.required],
    price: [null],
    originalPrice: [null],
    currency: ['BRL'],
    active: [true],
    isBestPrice: [false],
  });

  ngOnInit(): void {
    this.loadBlogs();
    this.loadStores();
  }

  loadBlogs(): void {
    this.adminApi.getBlogs().subscribe({
      next: (blogs) => {
        this.blogs.set(blogs);
        this.loadingBlogs.set(false);

        // Check if blogSlug is in route params
        const blogSlug = this.route.snapshot.queryParamMap.get('blog');
        if (blogSlug) {
          this.onBlogChange(blogSlug);
        }
      },
      error: () => this.loadingBlogs.set(false),
    });
  }

  loadStores(): void {
    this.adminApi.getStores().subscribe({
      next: (stores) => this.stores.set(stores),
    });
  }

  onBlogChange(slug: string): void {
    this.selectedBlogSlug.set(slug);
    const blog = this.blogs().find((b) => b.slug === slug) || null;
    this.selectedBlog.set(blog);
    if (blog) {
      this.loadProducts();
      this.loadCategories(blog.slug);
    } else {
      this.products.set([]);
      this.categories.set([]);
    }
  }

  loadCategories(blogSlug: string): void {
    this.loadingCategories.set(true);
    this.adminApi.getCategories(blogSlug, { forProducts: true }).subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loadingCategories.set(false);
      },
      error: () => this.loadingCategories.set(false),
    });
  }

  toggleCategory(categoryId: string): void {
    const current = new Set(this.selectedCategoryIds());
    if (current.has(categoryId)) {
      current.delete(categoryId);
    } else {
      current.add(categoryId);
    }
    this.selectedCategoryIds.set(current);
  }

  loadProducts(page = 0): void {
    const blog = this.selectedBlog();
    if (!blog) return;

    this.loading.set(true);
    this.currentPage.set(page);

    this.adminApi.getProducts(blog.slug, page, 20, false).subscribe({
      next: (response) => {
        this.products.set(response.content);
        this.pagination.set(response);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  getImageUrl(product: ProductResponse): string {
    if (product.imageUrl) return product.imageUrl;
    if (product.imageId) return `${environment.apiUrl}/api/v1/files/${product.imageId}/download`;
    return '';
  }

  // Image Upload Methods
  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    
    // Preview
    const reader = new FileReader();
    reader.onload = (e) => {
      this.imagePreview.set(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    // Upload
    this.uploadingImage.set(true);
    this.adminApi.uploadFile(file).subscribe({
      next: (response) => {
        this.uploadedImageId.set(response.fileId);
        this.uploadingImage.set(false);
        // Clear URL if image was uploaded
        this.form.patchValue({ imageUrl: '' });
      },
      error: (err) => {
        this.uploadingImage.set(false);
        this.error.set(err.error?.message || 'Erro ao enviar imagem');
        this.imagePreview.set(null);
      },
    });
  }

  removeImage(): void {
    this.imagePreview.set(null);
    this.uploadedImageId.set(null);
    // If editing, also clear the imageId from form
    if (this.editingProduct()) {
      // Clear imageId to signal removal
    }
  }

  openModal(): void {
    this.form.reset();
    this.editingProduct.set(null);
    this.error.set(null);
    this.imagePreview.set(null);
    this.uploadedImageId.set(null);
    this.selectedCategoryIds.set(new Set());
    this.showModal.set(true);
  }

  editProduct(product: ProductResponse): void {
    this.editingProduct.set(product);
    this.form.patchValue({
      name: product.name,
      description: product.description || '',
      imageUrl: product.imageUrl || '',
      brand: product.brand || '',
      rating: product.rating,
      reviewCount: product.reviewCount,
    });
    this.error.set(null);
    // Populate selected categories
    const categoryIds = product.categories?.map(c => c.id) || [];
    this.selectedCategoryIds.set(new Set(categoryIds));
    // Se há imageId, mostrar o preview da imagem existente
    if (product.imageId) {
      this.imagePreview.set(`${environment.apiUrl}/api/v1/files/${product.imageId}/download`);
      this.uploadedImageId.set(product.imageId);
    } else {
      this.imagePreview.set(null);
      this.uploadedImageId.set(null);
    }
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editingProduct.set(null);
    this.imagePreview.set(null);
    this.uploadedImageId.set(null);
    this.selectedCategoryIds.set(new Set());
  }

  onSubmit(): void {
    if (this.form.invalid || !this.selectedBlog()) return;

    this.saving.set(true);
    this.error.set(null);

    const formValue = this.form.value;
    const editing = this.editingProduct();
    const categoryIds = Array.from(this.selectedCategoryIds());

    if (editing) {
      const request: UpdateProductRequest = {
        name: formValue.name,
        description: formValue.description || undefined,
        imageUrl: this.uploadedImageId() ? undefined : (formValue.imageUrl || undefined),
        imageId: this.uploadedImageId() || undefined,
        brand: formValue.brand || undefined,
        categoryIds: categoryIds,
        rating: formValue.rating || undefined,
        reviewCount: formValue.reviewCount || undefined,
      };

      this.adminApi.updateProduct(this.selectedBlog()!.slug, editing.id, request).subscribe({
        next: () => {
          this.saving.set(false);
          this.closeModal();
          this.loadProducts(this.currentPage());
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(err.error?.message || 'Erro ao atualizar produto');
        },
      });
    } else {
      const request: CreateProductRequest = {
        name: formValue.name,
        description: formValue.description || undefined,
        imageUrl: this.uploadedImageId() ? undefined : (formValue.imageUrl || undefined),
        imageId: this.uploadedImageId() || undefined,
        brand: formValue.brand || undefined,
        categoryIds: categoryIds.length > 0 ? categoryIds : undefined,
        rating: formValue.rating || undefined,
        reviewCount: formValue.reviewCount || undefined,
      };

      this.adminApi.createProduct(this.selectedBlog()!.slug, request).subscribe({
        next: () => {
          this.saving.set(false);
          this.closeModal();
          this.loadProducts();
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(err.error?.message || 'Erro ao criar produto');
        },
      });
    }
  }

  toggleActive(product: ProductResponse): void {
    this.adminApi
      .updateProduct(this.selectedBlog()!.slug, product.id, { active: !product.active })
      .subscribe({
        next: () => this.loadProducts(this.currentPage()),
      });
  }

  deleteProduct(product: ProductResponse): void {
    if (confirm(`Tem certeza que deseja excluir "${product.name}"?`)) {
      this.adminApi.deleteProduct(this.selectedBlog()!.slug, product.id).subscribe({
        next: () => this.loadProducts(this.currentPage()),
      });
    }
  }

  // Links Management
  manageLinks(product: ProductResponse): void {
    this.linkProduct.set(product);
    this.linkForm.reset({
      currency: 'BRL',
      active: true,
      isBestPrice: false,
    });
    this.editingLink.set(null);
    this.linkError.set(null);
    this.showLinksModal.set(true);
  }

  closeLinksModal(): void {
    this.showLinksModal.set(false);
    this.linkProduct.set(null);
    this.editingLink.set(null);
  }

  editLink(link: ProductLinkResponse): void {
    this.editingLink.set(link);
    this.linkForm.patchValue({
      storeId: link.store.id,
      affiliateUrl: link.affiliateUrl,
      price: link.price,
      originalPrice: link.originalPrice,
      currency: link.currency || 'BRL',
      active: link.active,
      isBestPrice: link.isBestPrice,
    });
  }

  cancelEditLink(): void {
    this.editingLink.set(null);
    this.linkForm.reset({
      currency: 'BRL',
      active: true,
      isBestPrice: false,
    });
  }

  onSubmitLink(): void {
    if (this.linkForm.invalid || !this.linkProduct() || !this.selectedBlog()) return;

    this.savingLink.set(true);
    this.linkError.set(null);

    const formValue = this.linkForm.value;
    const product = this.linkProduct()!;
    const editing = this.editingLink();

    if (editing) {
      const request: UpdateProductLinkRequest = {
        storeId: formValue.storeId,
        affiliateUrl: formValue.affiliateUrl,
        price: formValue.price || undefined,
        originalPrice: formValue.originalPrice || undefined,
        currency: formValue.currency,
        active: formValue.active,
        isBestPrice: formValue.isBestPrice,
      };

      this.adminApi.updateProductLink(this.selectedBlog()!.slug, product.id, editing.id, request).subscribe({
        next: () => {
          this.savingLink.set(false);
          this.cancelEditLink();
          this.refreshProductLinks(product.id);
        },
        error: (err) => {
          this.savingLink.set(false);
          this.linkError.set(err.error?.message || 'Erro ao atualizar link');
        },
      });
    } else {
      const request: CreateProductLinkRequest = {
        storeId: formValue.storeId,
        affiliateUrl: formValue.affiliateUrl,
        price: formValue.price || undefined,
        originalPrice: formValue.originalPrice || undefined,
        currency: formValue.currency,
        active: formValue.active,
        isBestPrice: formValue.isBestPrice,
      };

      this.adminApi.addProductLink(this.selectedBlog()!.slug, product.id, request).subscribe({
        next: () => {
          this.savingLink.set(false);
          this.linkForm.reset({
            currency: 'BRL',
            active: true,
            isBestPrice: false,
          });
          this.refreshProductLinks(product.id);
        },
        error: (err) => {
          this.savingLink.set(false);
          this.linkError.set(err.error?.message || 'Erro ao criar link');
        },
      });
    }
  }

  deleteLink(link: ProductLinkResponse): void {
    const product = this.linkProduct();
    if (!product || !this.selectedBlog()) return;

    if (confirm(`Tem certeza que deseja excluir o link de "${link.store.name}"?`)) {
      this.adminApi.removeProductLink(this.selectedBlog()!.slug, product.id, link.id).subscribe({
        next: () => this.refreshProductLinks(product.id),
      });
    }
  }

  private refreshProductLinks(productId: string): void {
    // Reload the product to get updated links
    this.adminApi.getProduct(this.selectedBlog()!.slug, productId).subscribe({
      next: (product) => {
        this.linkProduct.set(product);
        // Also update in the products list
        const products = this.products();
        const index = products.findIndex((p) => p.id === productId);
        if (index !== -1) {
          products[index] = product;
          this.products.set([...products]);
        }
      },
    });
  }
}
