import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApiService } from '../../../../core/services/admin-api.service';
import {
  ProductResponse,
  StoreResponse,
  ProductLinkResponse,
  UpdateProductRequest,
  CreateProductLinkRequest,
  UpdateProductLinkRequest
} from '../../../../core/models';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, DatePipe, CurrencyPipe],
  template: `
    <div class="product-detail-page">
      <header class="page-header">
        <div class="header-left">
          <a [routerLink]="['/admin/blogs', blogSlug()]" class="back-link">← Voltar para o Blog</a>
          @if (product()) {
            <h1>{{ product()!.name }}</h1>
            <span class="status-badge" [class.active]="product()!.active" [class.inactive]="!product()!.active">
              {{ product()!.active ? 'Ativo' : 'Inativo' }}
            </span>
          } @else {
            <h1>Carregando...</h1>
          }
        </div>
        @if (product()) {
          <div class="header-actions">
            <button class="btn-toggle" (click)="toggleActive()">
              <span class="material-symbols-outlined">{{ product()!.active ? 'toggle_on' : 'toggle_off' }}</span> {{ product()!.active ? 'Desativar' : 'Ativar' }}
            </button>
            <button class="btn-delete" (click)="deleteProduct()"><span class="material-symbols-outlined">delete</span> Excluir</button>
          </div>
        }
      </header>

      @if (loading()) {
        <div class="loading">
          <div class="spinner"></div>
          <p>Carregando...</p>
        </div>
      } @else if (product()) {
        <div class="content-grid">
          <!-- Product Info -->
          <div class="card product-card">
            <div class="card-header">
              <h2><span class="material-symbols-outlined">inventory_2</span> Informações do Produto</h2>
            </div>
            <form [formGroup]="productForm" (ngSubmit)="saveProduct()" class="card-body">
              <div class="product-image-section">
                @if (imagePreview()) {
                  <div class="image-preview">
                    <img [src]="imagePreview()" [alt]="product()!.name" />
                    <button type="button" class="remove-image" (click)="removeImage()">✕</button>
                  </div>
                } @else {
                  <div class="upload-placeholder" (click)="imageInput.click()">
                    <span class="material-symbols-outlined">photo_camera</span>
                    <span>Adicionar imagem</span>
                  </div>
                }
                <input #imageInput type="file" accept="image/*" (change)="onImageSelected($event)" hidden />
                <input type="url" formControlName="imageUrl" placeholder="Ou insira uma URL de imagem" class="url-input" />
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="name">Nome *</label>
                  <input type="text" id="name" formControlName="name" />
                </div>
                <div class="form-group">
                  <label for="brand">Marca</label>
                  <input type="text" id="brand" formControlName="brand" />
                </div>
              </div>

              <div class="form-group">
                <label for="description">Descrição</label>
                <textarea id="description" formControlName="description" rows="3"></textarea>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="category">Categoria</label>
                  <input type="text" id="category" formControlName="category" />
                </div>
                <div class="form-group">
                  <label for="rating">Avaliação</label>
                  <input type="number" id="rating" formControlName="rating" step="0.1" min="0" max="5" />
                </div>
              </div>

              @if (productError()) {
                <div class="alert alert-error">{{ productError() }}</div>
              }
              @if (productSuccess()) {
                <div class="alert alert-success">{{ productSuccess() }}</div>
              }

              <div class="form-actions">
                <button type="submit" class="btn-save" [disabled]="savingProduct()">
                  {{ savingProduct() ? 'Salvando...' : 'Salvar Alterações' }}
                </button>
              </div>
            </form>
          </div>

          <!-- Links Section -->
          <div class="card links-card">
            <div class="card-header">
              <h2><span class="material-symbols-outlined">link</span> Links de Afiliado</h2>
              <button class="btn-add-small" (click)="openLinkModal()">+ Novo Link</button>
            </div>
            <div class="card-body">
              @if (product()!.links && product()!.links.length > 0) {
                <div class="links-list">
                  @for (link of product()!.links; track link.id) {
                    <div class="link-item">
                      <div class="link-store" [style.border-left-color]="link.store.color || '#667eea'">
                        <div class="store-info">
                          <strong>{{ link.store.name }}</strong>
                          @if (link.isBestPrice) {
                            <span class="best-badge"><span class="material-symbols-outlined">star</span> Melhor Preço</span>
                          }
                        </div>
                        <span class="link-status" [class.active]="link.active">
                          <span class="material-symbols-outlined">{{ link.active ? 'check_circle' : 'cancel' }}</span> {{ link.active ? 'Ativo' : 'Inativo' }}
                        </span>
                      </div>
                      <div class="link-details">
                        <a [href]="link.affiliateUrl" target="_blank" class="link-url">{{ link.affiliateUrl }}</a>
                        <div class="link-meta">
                          @if (link.price) {
                            <div class="link-prices">
                              @if (link.originalPrice && link.originalPrice > link.price) {
                                <span class="original-price">{{ link.originalPrice | currency:'BRL' }}</span>
                              }
                              <span class="current-price">{{ link.price | currency:'BRL' }}</span>
                            </div>
                          }
                          <span class="clicks">{{ link.clickCount }} cliques</span>
                        </div>
                      </div>
                      <div class="link-actions">
                        <button (click)="editLink(link)" class="btn-icon" title="Editar"><span class="material-symbols-outlined">edit</span></button>
                        <button (click)="deleteLink(link)" class="btn-icon btn-icon-delete" title="Excluir"><span class="material-symbols-outlined">delete</span></button>
                      </div>
                    </div>
                  }
                </div>
              } @else {
                <div class="empty-links">
                  <span class="material-symbols-outlined">link</span>
                  <p>Nenhum link cadastrado</p>
                  <button class="btn-add-small" (click)="openLinkModal()">+ Adicionar link</button>
                </div>
              }
            </div>
          </div>

          <!-- Info Card -->
          <div class="card info-card">
            <div class="card-header">
              <h2><span class="material-symbols-outlined">info</span> Informações</h2>
            </div>
            <div class="card-body">
              <dl>
                <dt>ID</dt>
                <dd><code>{{ product()!.id }}</code></dd>
                <dt>Blog</dt>
                <dd>{{ product()!.blogSlug }}</dd>
                <dt>Criado em</dt>
                <dd>{{ product()!.createdAt | date:'dd/MM/yyyy HH:mm' }}</dd>
                <dt>Atualizado em</dt>
                <dd>{{ product()!.updatedAt | date:'dd/MM/yyyy HH:mm' }}</dd>
              </dl>
            </div>
          </div>
        </div>
      }

      <!-- Link Modal -->
      @if (showLinkModal()) {
        <div class="modal-overlay" (click)="closeLinkModal()">
          <div class="modal" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>{{ editingLink() ? 'Editar Link' : 'Novo Link' }}</h2>
              <button class="btn-close" (click)="closeLinkModal()">✕</button>
            </div>
            <form [formGroup]="linkForm" (ngSubmit)="saveLink()" class="modal-body">
              <div class="form-group">
                <label for="storeId">Loja *</label>
                <select id="storeId" formControlName="storeId">
                  <option value="">Selecione uma loja</option>
                  @for (store of stores(); track store.id) {
                    <option [value]="store.id">{{ store.name }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label for="affiliateUrl">URL de Afiliado *</label>
                <input type="url" id="affiliateUrl" formControlName="affiliateUrl" placeholder="https://..." />
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="price">Preço Atual</label>
                  <input type="number" id="price" formControlName="price" step="0.01" />
                </div>
                <div class="form-group">
                  <label for="originalPrice">Preço Original</label>
                  <input type="number" id="originalPrice" formControlName="originalPrice" step="0.01" />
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
                <div class="alert alert-error">{{ linkError() }}</div>
              }
              <div class="modal-actions">
                <button type="button" class="btn-cancel" (click)="closeLinkModal()">Cancelar</button>
                <button type="submit" class="btn-save" [disabled]="savingLink()">
                  {{ savingLink() ? 'Salvando...' : (editingLink() ? 'Atualizar' : 'Adicionar') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Delete Modal -->
      @if (showDeleteModal()) {
        <div class="modal-overlay" (click)="showDeleteModal.set(false)">
          <div class="modal modal-small" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2><span class="material-symbols-outlined">warning</span> Confirmar Exclusão</h2>
              <button class="btn-close" (click)="showDeleteModal.set(false)">✕</button>
            </div>
            <div class="modal-body">
              <p class="delete-warning">Excluir o produto <strong>{{ product()?.name }}</strong>?</p>
              <p class="delete-info">Esta ação não pode ser desfeita. Todos os links de afiliado serão removidos.</p>
              <div class="modal-actions">
                <button type="button" class="btn-cancel" (click)="showDeleteModal.set(false)">Cancelar</button>
                <button type="button" class="btn-danger" (click)="confirmDelete()" [disabled]="deleting()">
                  {{ deleting() ? 'Excluindo...' : 'Excluir' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .product-detail-page {
      padding: 2rem;
      max-width: 1200px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid #e2e8f0;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .back-link {
      color: #64748b;
      text-decoration: none;
      font-size: 0.875rem;
      &:hover { color: #334155; }
    }

    h1 {
      margin: 0;
      font-size: 1.5rem;
      color: #1e293b;
    }

    .status-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 1rem;
      font-size: 0.75rem;
      font-weight: 600;
      &.active { background: #dcfce7; color: #166534; }
      &.inactive { background: #fee2e2; color: #991b1b; }
    }

    .header-actions {
      display: flex;
      gap: 0.5rem;
    }

    .btn-toggle, .btn-delete {
      padding: 0.5rem 1rem;
      border-radius: 0.5rem;
      font-size: 0.875rem;
      cursor: pointer;
      transition: all 0.2s;
    }

    .btn-toggle {
      background: white;
      border: 1px solid #e2e8f0;
      &:hover { background: #f8fafc; }
    }

    .btn-delete {
      background: transparent;
      border: 1px solid #ef4444;
      color: #ef4444;
      &:hover { background: #ef4444; color: white; }
    }

    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 4rem;
      color: #64748b;
    }

    .spinner {
      width: 40px;
      height: 40px;
      border: 3px solid #e2e8f0;
      border-top-color: #667eea;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }

    .content-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }

    @media (max-width: 1024px) {
      .content-grid { grid-template-columns: 1fr; }
    }

    .card {
      background: white;
      border-radius: 1rem;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
      overflow: hidden;
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem 1.5rem;
      border-bottom: 1px solid #f1f5f9;
      h2 { margin: 0; font-size: 1rem; color: #1e293b; }
    }

    .card-body { padding: 1.5rem; }

    .product-card { grid-column: 1 / -1; }
    .links-card { grid-column: 1 / -1; }

    .product-image-section {
      display: flex;
      gap: 1rem;
      margin-bottom: 1.5rem;
      align-items: flex-start;
    }

    .image-preview {
      position: relative;
      width: 150px;
      height: 150px;
      flex-shrink: 0;
      img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        border-radius: 0.5rem;
        border: 1px solid #e2e8f0;
      }
      .remove-image {
        position: absolute;
        top: -0.5rem;
        right: -0.5rem;
        background: #ef4444;
        color: white;
        border: none;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 0.75rem;
      }
    }

    .upload-placeholder {
      width: 150px;
      height: 150px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      background: #f8fafc;
      border: 2px dashed #e2e8f0;
      border-radius: 0.5rem;
      cursor: pointer;
      color: #64748b;
      font-size: 0.875rem;
      transition: border-color 0.2s;
      &:hover { border-color: #667eea; }
      span:first-child { font-size: 2rem; }
    }

    .url-input {
      flex: 1;
      padding: 0.75rem;
      border: 1px solid #e2e8f0;
      border-radius: 0.5rem;
      font-size: 0.875rem;
      &:focus { outline: none; border-color: #667eea; }
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      &.checkboxes {
        display: flex;
        gap: 1.5rem;
        margin-top: 0.5rem;
      }
    }

    .form-group {
      margin-bottom: 1rem;
      label {
        display: block;
        margin-bottom: 0.5rem;
        font-weight: 500;
        color: #374151;
        font-size: 0.875rem;
      }
      input, select, textarea {
        width: 100%;
        padding: 0.75rem;
        border: 1px solid #e2e8f0;
        border-radius: 0.5rem;
        font-size: 0.875rem;
        &:focus { outline: none; border-color: #667eea; box-shadow: 0 0 0 3px rgba(102,126,234,0.1); }
      }
      textarea { resize: vertical; }
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.875rem;
      cursor: pointer;
      input { width: auto; accent-color: #667eea; }
    }

    .form-actions { text-align: right; margin-top: 1rem; }

    .btn-save, .btn-add-small {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      padding: 0.75rem 1.5rem;
      border-radius: 0.5rem;
      cursor: pointer;
      font-weight: 500;
      transition: transform 0.2s, box-shadow 0.2s;
      &:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(102,126,234,0.3); }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }

    .btn-add-small { padding: 0.5rem 1rem; font-size: 0.875rem; }

    .alert {
      padding: 0.75rem 1rem;
      border-radius: 0.5rem;
      margin-bottom: 1rem;
      font-size: 0.875rem;
      &.alert-error { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
      &.alert-success { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
    }

    .links-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .link-item {
      display: grid;
      grid-template-columns: 180px 1fr auto;
      gap: 1rem;
      padding: 1rem;
      background: #f8fafc;
      border-radius: 0.5rem;
      border: 1px solid #e2e8f0;
      align-items: center;
    }

    .link-store {
      padding-left: 0.75rem;
      border-left: 3px solid #667eea;
      .store-info {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        strong { font-size: 0.9rem; }
      }
      .link-status {
        font-size: 0.7rem;
        color: #64748b;
        &.active { color: #16a34a; }
      }
    }

    .best-badge {
      font-size: 0.65rem;
      color: #f59e0b;
    }

    .link-details {
      .link-url {
        font-size: 0.75rem;
        color: #667eea;
        text-decoration: none;
        display: block;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 350px;
        &:hover { text-decoration: underline; }
      }
      .link-meta {
        display: flex;
        gap: 1rem;
        align-items: center;
        margin-top: 0.25rem;
      }
      .link-prices {
        display: flex;
        gap: 0.5rem;
        align-items: center;
      }
      .original-price {
        font-size: 0.75rem;
        color: #94a3b8;
        text-decoration: line-through;
      }
      .current-price {
        font-size: 0.875rem;
        font-weight: 600;
        color: #16a34a;
      }
      .clicks {
        font-size: 0.7rem;
        color: #94a3b8;
      }
    }

    .link-actions {
      display: flex;
      gap: 0.25rem;
    }

    .btn-icon {
      background: transparent;
      border: none;
      padding: 0.25rem 0.5rem;
      cursor: pointer;
      border-radius: 0.25rem;
      transition: background 0.2s;
      &:hover { background: #e2e8f0; }
      &.btn-icon-delete:hover { background: #fef2f2; }
    }

    .empty-links {
      text-align: center;
      padding: 2rem;
      color: #64748b;
      span { font-size: 2rem; display: block; margin-bottom: 0.5rem; }
      p { margin: 0 0 1rem; }
    }

    .info-card {
      dl {
        display: grid;
        gap: 0.75rem;
        margin: 0;
      }
      dt {
        font-size: 0.75rem;
        color: #64748b;
        text-transform: uppercase;
      }
      dd {
        margin: 0;
        font-size: 0.875rem;
        color: #1e293b;
        code {
          background: #f1f5f9;
          padding: 0.25rem 0.5rem;
          border-radius: 0.25rem;
          font-size: 0.8rem;
        }
      }
    }

    // Modal
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }

    .modal {
      background: white;
      border-radius: 1rem;
      width: 100%;
      max-width: 500px;
      max-height: 90vh;
      overflow-y: auto;
      animation: slideIn 0.2s ease;
      &.modal-small { max-width: 400px; }
    }

    @keyframes slideIn {
      from { transform: translateY(-20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid #e2e8f0;
      h2 { margin: 0; font-size: 1.125rem; }
    }

    .btn-close {
      background: transparent;
      border: none;
      font-size: 1.25rem;
      cursor: pointer;
      color: #64748b;
      padding: 0.25rem 0.5rem;
      border-radius: 0.25rem;
      &:hover { background: #f1f5f9; }
    }

    .modal-body { padding: 1.5rem; }

    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 1.5rem;
    }

    .btn-cancel {
      background: white;
      border: 1px solid #e2e8f0;
      padding: 0.75rem 1.25rem;
      border-radius: 0.5rem;
      cursor: pointer;
      font-weight: 500;
      &:hover { background: #f8fafc; }
    }

    .btn-danger {
      background: #ef4444;
      color: white;
      border: none;
      padding: 0.75rem 1.25rem;
      border-radius: 0.5rem;
      cursor: pointer;
      font-weight: 500;
      &:hover:not(:disabled) { background: #dc2626; }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }

    .delete-warning {
      font-size: 1rem;
      margin: 0 0 0.5rem;
    }

    .delete-info {
      color: #64748b;
      font-size: 0.875rem;
      margin: 0;
    }

    @media (max-width: 768px) {
      .page-header { flex-direction: column; gap: 1rem; align-items: flex-start; }
      .link-item { grid-template-columns: 1fr; }
      .form-row { grid-template-columns: 1fr; }
      .product-image-section { flex-direction: column; }
    }
  `
})
export class ProductDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private adminApi = inject(AdminApiService);

  blogSlug = signal<string>('');
  productId = signal<string>('');
  product = signal<ProductResponse | null>(null);
  loading = signal(true);
  stores = signal<StoreResponse[]>([]);

  // Product form
  productForm: FormGroup;
  savingProduct = signal(false);
  productError = signal<string | null>(null);
  productSuccess = signal<string | null>(null);
  uploadedImageId = signal<string | null>(null);
  imagePreview = signal<string | null>(null);

  // Link modal
  showLinkModal = signal(false);
  editingLink = signal<ProductLinkResponse | null>(null);
  linkForm: FormGroup;
  savingLink = signal(false);
  linkError = signal<string | null>(null);

  // Delete modal
  showDeleteModal = signal(false);
  deleting = signal(false);

  constructor() {
    this.productForm = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      brand: [''],
      imageUrl: [''],
      category: [''],
      rating: [null]
    });

    this.linkForm = this.fb.group({
      storeId: ['', Validators.required],
      affiliateUrl: ['', Validators.required],
      price: [null],
      originalPrice: [null],
      currency: ['BRL'],
      active: [true],
      isBestPrice: [false]
    });
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const blogSlug = params.get('slug');
      const productId = params.get('productId');
      if (blogSlug && productId) {
        this.blogSlug.set(blogSlug);
        this.productId.set(productId);
        this.loadProduct();
        this.loadStores();
      }
    });
  }

  loadProduct(): void {
    this.loading.set(true);
    this.adminApi.getProduct(this.blogSlug(), this.productId()).subscribe({
      next: (product: ProductResponse) => {
        this.product.set(product);
        this.productForm.patchValue({
          name: product.name,
          description: product.description || '',
          brand: product.brand || '',
          imageUrl: product.imageUrl || '',
          category: product.category || '',
          rating: product.rating
        });
        if (product.imageId) {
          this.uploadedImageId.set(product.imageId);
          this.imagePreview.set(this.getImageUrl(product.imageId));
        } else if (product.imageUrl) {
          this.imagePreview.set(product.imageUrl);
        }
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.router.navigate(['/admin/blogs', this.blogSlug()]);
      }
    });
  }

  loadStores(): void {
    this.adminApi.getStores().subscribe({
      next: (stores: StoreResponse[]) => this.stores.set(stores),
      error: () => {}
    });
  }

  getImageUrl(imageId: string): string {
    return `${environment.apiUrl}/api/v1/files/${imageId}/download`;
  }

  onImageSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      this.adminApi.uploadFile(file).subscribe({
        next: (response) => {
          this.uploadedImageId.set(response.fileId);
          const reader = new FileReader();
          reader.onload = () => this.imagePreview.set(reader.result as string);
          reader.readAsDataURL(file);
        },
        error: (err: any) => {
          this.productError.set(err.error?.message || 'Erro ao fazer upload da imagem');
        }
      });
    }
  }

  removeImage(): void {
    this.uploadedImageId.set(null);
    this.imagePreview.set(null);
    this.productForm.patchValue({ imageUrl: '' });
  }

  saveProduct(): void {
    if (this.productForm.invalid) return;
    this.savingProduct.set(true);
    this.productError.set(null);
    this.productSuccess.set(null);

    const formValue = this.productForm.value;
    const request: UpdateProductRequest = {
      name: formValue.name,
      description: formValue.description || undefined,
      imageUrl: this.uploadedImageId() ? undefined : (formValue.imageUrl || undefined),
      imageId: this.uploadedImageId() || undefined,
      brand: formValue.brand || undefined,
      category: formValue.category || undefined,
      rating: formValue.rating || undefined
    };

    this.adminApi.updateProduct(this.blogSlug(), this.productId(), request).subscribe({
      next: (product: ProductResponse) => {
        this.product.set(product);
        this.savingProduct.set(false);
        this.productSuccess.set('Produto atualizado com sucesso!');
        setTimeout(() => this.productSuccess.set(null), 3000);
      },
      error: (err: any) => {
        this.savingProduct.set(false);
        this.productError.set(err.error?.message || 'Erro ao atualizar produto');
      }
    });
  }

  toggleActive(): void {
    const product = this.product();
    if (!product) return;
    
    this.adminApi.updateProduct(this.blogSlug(), this.productId(), { active: !product.active }).subscribe({
      next: (updated: ProductResponse) => this.product.set(updated),
      error: (err: any) => alert(err.error?.message || 'Erro ao atualizar')
    });
  }

  deleteProduct(): void {
    this.showDeleteModal.set(true);
  }

  confirmDelete(): void {
    this.deleting.set(true);
    this.adminApi.deleteProduct(this.blogSlug(), this.productId()).subscribe({
      next: () => {
        this.deleting.set(false);
        this.router.navigate(['/admin/blogs', this.blogSlug()]);
      },
      error: (err: any) => {
        this.deleting.set(false);
        alert(err.error?.message || 'Erro ao excluir produto');
      }
    });
  }

  // Link methods
  openLinkModal(link?: ProductLinkResponse): void {
    this.editingLink.set(link || null);
    this.linkError.set(null);
    if (link) {
      this.linkForm.patchValue({
        storeId: link.store.id,
        affiliateUrl: link.affiliateUrl,
        price: link.price,
        originalPrice: link.originalPrice,
        currency: link.currency || 'BRL',
        active: link.active,
        isBestPrice: link.isBestPrice
      });
    } else {
      this.linkForm.reset({ currency: 'BRL', active: true, isBestPrice: false });
    }
    this.showLinkModal.set(true);
  }

  closeLinkModal(): void {
    this.showLinkModal.set(false);
    this.editingLink.set(null);
  }

  editLink(link: ProductLinkResponse): void {
    this.openLinkModal(link);
  }

  saveLink(): void {
    if (this.linkForm.invalid) return;
    this.savingLink.set(true);
    this.linkError.set(null);

    const data = this.linkForm.value;
    const editing = this.editingLink();
    const obs = editing
      ? this.adminApi.updateProductLink(this.blogSlug(), this.productId(), editing.id, data)
      : this.adminApi.addProductLink(this.blogSlug(), this.productId(), data);

    obs.subscribe({
      next: () => {
        this.savingLink.set(false);
        this.closeLinkModal();
        this.loadProduct();
      },
      error: (err: any) => {
        this.savingLink.set(false);
        this.linkError.set(err.error?.message || 'Erro ao salvar link');
      }
    });
  }

  deleteLink(link: ProductLinkResponse): void {
    if (!confirm('Excluir este link?')) return;
    this.adminApi.removeProductLink(this.blogSlug(), this.productId(), link.id).subscribe({
      next: () => this.loadProduct(),
      error: (err: any) => alert(err.error?.message || 'Erro ao excluir')
    });
  }
}
