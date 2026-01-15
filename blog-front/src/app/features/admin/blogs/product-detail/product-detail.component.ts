import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AdminApiService } from '../../../../core/services';
import { 
  ProductResponse, 
  UpdateProductRequest,
  StoreResponse,
  ProductLinkResponse,
  CreateProductLinkRequest,
  UpdateProductLinkRequest,
  CategoryResponse
} from '../../../../core/models';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, CurrencyPipe, RouterLink],
  template: `
    <div class="product-detail-page">
      <header class="page-header">
        <div class="header-left">
          <a [routerLink]="['/admin/blogs', slug()]" class="back-link">
            <span class="material-symbols-outlined">arrow_back</span> Voltar
          </a>
          <div class="title-section">
            <h1>{{ product()?.name || 'Produto' }}</h1>
            <p>Gerencie os detalhes e links de afiliado</p>
          </div>
        </div>
        <div class="header-actions">
          <button (click)="toggleActive()" class="btn-toggle" [class.active]="product()?.active">
            <span class="material-symbols-outlined">{{ product()?.active ? 'toggle_on' : 'toggle_off' }}</span>
            {{ product()?.active ? 'Ativo' : 'Inativo' }}
          </button>
          <button (click)="confirmDelete()" class="btn-delete">
            <span class="material-symbols-outlined">delete</span> Excluir
          </button>
        </div>
      </header>

      @if (loading()) {
        <div class="loading">
          <div class="spinner"></div>
          <p>Carregando produto...</p>
        </div>
      } @else if (product()) {
        <div class="content-grid">
          <!-- Informações do Produto -->
          <section class="card product-info-card">
            <h2><span class="material-symbols-outlined">inventory_2</span> Informações do Produto</h2>
            <form [formGroup]="form" (ngSubmit)="saveProduct()">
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
                  @if (imagePreview() || product()?.imageId || product()?.imageUrl) {
                    <div class="image-preview">
                      <img [src]="imagePreview() || getImageUrl(product()!)" alt="Preview" />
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
                <label>Categorias</label>
                <div class="categories-selection">
                  @if (loadingCategories()) {
                    <div class="loading-inline">Carregando categorias...</div>
                  } @else if (categories().length === 0) {
                    <div class="no-categories">
                      <span>Nenhuma categoria cadastrada.</span>
                      <a [routerLink]="['/admin/blogs', slug(), 'product-categories']" class="create-category-link">Criar categorias</a>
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

              <div class="form-actions">
                <button type="submit" [disabled]="form.invalid || saving()" class="btn-primary">
                  {{ saving() ? 'Salvando...' : 'Salvar Alterações' }}
                </button>
              </div>
            </form>
          </section>

          <!-- Links de Afiliado -->
          <section class="card links-card">
            <h2><span class="material-symbols-outlined">link</span> Links de Afiliado</h2>
            
            <!-- Lista de Links -->
            <div class="links-list">
              @if (product()?.links?.length) {
                @for (link of product()!.links; track link.id) {
                  <div class="link-item" [style.border-left-color]="link.store.color">
                    <div class="link-header">
                      <strong>{{ link.store.name }}</strong>
                      @if (link.isBestPrice) {
                        <span class="best-badge"><span class="material-symbols-outlined">star</span> Melhor Preço</span>
                      }
                      <span class="status-badge" [class.active]="link.active">{{ link.active ? 'Ativo' : 'Inativo' }}</span>
                    </div>
                    <div class="link-url">{{ link.affiliateUrl }}</div>
                    @if (link.price) {
                      <div class="link-prices">
                        @if (link.originalPrice && link.originalPrice > link.price) {
                          <span class="original">{{ link.originalPrice | currency:(link.currency || 'BRL') }}</span>
                        }
                        <span class="current">{{ link.price | currency:(link.currency || 'BRL') }}</span>
                      </div>
                    }
                    <div class="link-stats">{{ link.clickCount }} cliques</div>
                    <div class="link-actions">
                      <button (click)="editLink(link)" class="btn-icon"><span class="material-symbols-outlined">edit</span></button>
                      <button (click)="deleteLink(link)" class="btn-icon btn-delete"><span class="material-symbols-outlined">delete</span></button>
                    </div>
                  </div>
                }
              } @else {
                <p class="no-links">Nenhum link cadastrado.</p>
              }
            </div>

            <!-- Formulário de Link -->
            <div class="new-link-section">
              <h3>{{ editingLink() ? 'Editar Link' : 'Adicionar Link' }}</h3>
              <form [formGroup]="linkForm" (ngSubmit)="saveLink()">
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
                    <label for="price">Preço</label>
                    <input type="number" id="price" formControlName="price" step="0.01" placeholder="0.00" />
                  </div>
                  <div class="form-group">
                    <label for="originalPrice">Preço Original</label>
                    <input type="number" id="originalPrice" formControlName="originalPrice" step="0.01" placeholder="0.00" />
                  </div>
                  <div class="form-group">
                    <label for="currency">Moeda</label>
                    <select id="currency" formControlName="currency">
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
                    {{ savingLink() ? 'Salvando...' : (editingLink() ? 'Atualizar' : 'Adicionar') }}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      }
    </div>
  `,
  styles: `
    .product-detail-page {
      padding: 2rem;
      max-width: 1400px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 2rem;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .header-left {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      color: #667eea;
      text-decoration: none;
      font-size: 0.9rem;
      &:hover { text-decoration: underline; }
    }

    .title-section h1 {
      margin: 0;
      color: #1a1a2e;
    }

    .title-section p {
      margin: 0.25rem 0 0;
      color: #666;
    }

    .header-actions {
      display: flex;
      gap: 0.75rem;
    }

    .btn-toggle {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      background: white;
      cursor: pointer;
      color: #999;
      &.active { color: #10b981; border-color: #10b981; }
    }

    .btn-delete {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
      border: 1px solid #ef4444;
      border-radius: 8px;
      background: white;
      color: #ef4444;
      cursor: pointer;
      &:hover { background: #fef2f2; }
    }

    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 4rem;
      gap: 1rem;
    }

    .spinner {
      width: 40px;
      height: 40px;
      border: 3px solid #f3f3f3;
      border-top: 3px solid #667eea;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .content-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2rem;
    }

    @media (max-width: 1024px) {
      .content-grid { grid-template-columns: 1fr; }
    }

    .card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

      h2 {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin: 0 0 1.5rem;
        font-size: 1.25rem;
        color: #1a1a2e;
        .material-symbols-outlined { color: #667eea; }
      }
    }

    .form-group {
      margin-bottom: 1rem;

      label {
        display: block;
        margin-bottom: 0.5rem;
        font-weight: 500;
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
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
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
      input { width: auto; }
    }

    .form-hint {
      font-size: 0.85rem;
      color: #666;
      margin: 0.5rem 0;
    }

    .image-upload-area {
      margin-bottom: 0.5rem;
    }

    .upload-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 2rem;
      border: 2px dashed #e0e0e0;
      border-radius: 8px;
      cursor: pointer;
      color: #999;
      transition: border-color 0.2s;
      &:hover { border-color: #667eea; }
      .icon { font-size: 2rem; margin-bottom: 0.5rem; }
    }

    .image-preview {
      position: relative;
      display: inline-block;
      img {
        max-width: 200px;
        max-height: 200px;
        border-radius: 8px;
        object-fit: cover;
      }
      .remove-image {
        position: absolute;
        top: -8px;
        right: -8px;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: #ef4444;
        color: white;
        border: none;
        cursor: pointer;
        font-size: 12px;
      }
    }

    .upload-progress {
      padding: 0.5rem;
      color: #667eea;
      font-size: 0.9rem;
    }

    .categories-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
    }

    .manage-categories-link {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      font-size: 0.85rem;
      color: #667eea;
      text-decoration: none;
      &:hover { text-decoration: underline; }
      .material-symbols-outlined { font-size: 1rem; }
    }

    .categories-selection {
      padding: 0.5rem 0;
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
      border: 2px solid #e0e0e0;
      border-radius: 20px;
      background: white;
      cursor: pointer;
      font-size: 0.9rem;
      transition: all 0.2s;

      &:hover { border-color: var(--cat-color, #667eea); }
      &.selected {
        border-color: var(--cat-color, #667eea);
        background: color-mix(in srgb, var(--cat-color, #667eea) 10%, white);
      }
      .cat-icon { font-size: 1rem; }
      .check { font-size: 1rem; color: var(--cat-color, #667eea); }
    }

    .no-categories {
      color: #666;
      font-size: 0.9rem;
    }

    .create-category-link {
      color: #667eea;
      margin-left: 0.5rem;
    }

    .loading-inline {
      color: #666;
      font-size: 0.9rem;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      margin-top: 1.5rem;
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
      &:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4); }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }

    .btn-secondary {
      background: white;
      color: #333;
      border: 1px solid #e0e0e0;
      padding: 0.75rem 1.5rem;
      border-radius: 8px;
      cursor: pointer;
      &:hover { background: #f8f8f8; }
    }

    .alert-error {
      padding: 0.75rem 1rem;
      background: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 8px;
      color: #dc2626;
      margin: 1rem 0;
    }

    /* Links Section */
    .links-list {
      margin-bottom: 1.5rem;
    }

    .link-item {
      padding: 1rem;
      border: 1px solid #e0e0e0;
      border-left: 4px solid #667eea;
      border-radius: 8px;
      margin-bottom: 0.75rem;
      position: relative;
    }

    .link-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      margin-bottom: 0.5rem;
      flex-wrap: wrap;
    }

    .best-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.25rem 0.5rem;
      background: #fef3c7;
      color: #d97706;
      border-radius: 4px;
      font-size: 0.75rem;
      .material-symbols-outlined { font-size: 0.9rem; }
    }

    .status-badge {
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      font-size: 0.75rem;
      background: #fef2f2;
      color: #ef4444;
      &.active { background: #ecfdf5; color: #10b981; }
    }

    .link-url {
      font-size: 0.85rem;
      color: #666;
      word-break: break-all;
      margin-bottom: 0.5rem;
    }

    .link-prices {
      margin-bottom: 0.25rem;
      .original {
        text-decoration: line-through;
        color: #999;
        font-size: 0.85rem;
        margin-right: 0.5rem;
      }
      .current { font-weight: 600; color: #10b981; }
    }

    .link-stats {
      font-size: 0.85rem;
      color: #666;
    }

    .link-actions {
      position: absolute;
      top: 0.75rem;
      right: 0.75rem;
      display: flex;
      gap: 0.25rem;
    }

    .btn-icon {
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: none;
      background: #f3f4f6;
      border-radius: 6px;
      cursor: pointer;
      color: #666;
      &:hover { background: #e5e7eb; }
      &.btn-delete { color: #ef4444; &:hover { background: #fef2f2; } }
      .material-symbols-outlined { font-size: 1.1rem; }
    }

    .no-links {
      text-align: center;
      color: #999;
      padding: 2rem;
    }

    .new-link-section {
      border-top: 1px solid #e0e0e0;
      padding-top: 1.5rem;
      h3 { margin: 0 0 1rem; font-size: 1rem; color: #333; }
    }
  `,
})
export class ProductDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private adminApi = inject(AdminApiService);
  private fb = inject(FormBuilder);

  slug = signal<string>('');
  productId = signal<string>('');
  product = signal<ProductResponse | null>(null);
  loading = signal(true);
  saving = signal(false);
  error = signal<string | null>(null);

  // Image
  imagePreview = signal<string | null>(null);
  uploadedImageId = signal<string | null>(null);
  uploadingImage = signal(false);

  // Categories
  categories = signal<CategoryResponse[]>([]);
  loadingCategories = signal(false);
  selectedCategoryIds = signal<Set<string>>(new Set());

  // Stores & Links
  stores = signal<StoreResponse[]>([]);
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
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      const productId = params.get('productId');
      if (slug && productId) {
        this.slug.set(slug);
        this.productId.set(productId);
        this.loadProduct();
        this.loadCategories();
        this.loadStores();
      }
    });
  }

  loadProduct(): void {
    this.loading.set(true);
    this.adminApi.getProduct(this.slug(), this.productId()).subscribe({
      next: (product) => {
        this.product.set(product);
        this.form.patchValue({
          name: product.name,
          description: product.description,
          imageUrl: product.imageUrl,
          brand: product.brand,
          rating: product.rating,
          reviewCount: product.reviewCount,
        });
        // Set selected categories
        if (product.categories) {
          this.selectedCategoryIds.set(new Set(product.categories.map((c) => c.id)));
        }
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.router.navigate(['/admin/blogs', this.slug()]);
      },
    });
  }

  loadCategories(): void {
    this.loadingCategories.set(true);
    this.adminApi.getCategories(this.slug(), { forProducts: true }).subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loadingCategories.set(false);
      },
      error: () => this.loadingCategories.set(false),
    });
  }

  loadStores(): void {
    this.adminApi.getStores().subscribe({
      next: (stores) => this.stores.set(stores),
    });
  }

  toggleCategory(categoryId: string): void {
    const ids = new Set(this.selectedCategoryIds());
    if (ids.has(categoryId)) {
      ids.delete(categoryId);
    } else {
      ids.add(categoryId);
    }
    this.selectedCategoryIds.set(ids);
  }

  getImageUrl(product: ProductResponse): string {
    if (product.imageId) {
      return `${environment.apiUrl}/api/v1/files/${product.imageId}/download`;
    }
    return product.imageUrl || '';
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    const file = input.files[0];
    this.uploadingImage.set(true);

    // Preview
    const reader = new FileReader();
    reader.onload = () => this.imagePreview.set(reader.result as string);
    reader.readAsDataURL(file);

    // Upload
    this.adminApi.uploadFile(file).subscribe({
      next: (response) => {
        this.uploadedImageId.set(response.fileId);
        this.uploadingImage.set(false);
      },
      error: () => {
        this.uploadingImage.set(false);
        this.error.set('Erro ao fazer upload da imagem');
      },
    });
  }

  removeImage(): void {
    this.imagePreview.set(null);
    this.uploadedImageId.set(null);
    this.form.patchValue({ imageUrl: '' });
    
    // Marca que a imagem deve ser removida
    this.saving.set(true);
    const request: UpdateProductRequest = {
      removeImage: true
    };
    
    this.adminApi.updateProduct(this.slug(), this.productId(), request).subscribe({
      next: (product) => {
        this.product.set(product);
        this.saving.set(false);
      },
      error: () => {
        this.saving.set(false);
      }
    });
  }

  saveProduct(): void {
    if (this.form.invalid) return;

    this.saving.set(true);
    this.error.set(null);

    const formValue = this.form.value;
    const categoryIds = Array.from(this.selectedCategoryIds());

    const request: UpdateProductRequest = {
      name: formValue.name,
      description: formValue.description || undefined,
      imageUrl: this.uploadedImageId() ? undefined : formValue.imageUrl || undefined,
      imageId: this.uploadedImageId() || undefined,
      brand: formValue.brand || undefined,
      categoryIds: categoryIds,
      rating: formValue.rating || undefined,
      reviewCount: formValue.reviewCount || undefined,
    };

    this.adminApi.updateProduct(this.slug(), this.productId(), request).subscribe({
      next: (product) => {
        this.product.set(product);
        this.saving.set(false);
        this.uploadedImageId.set(null);
        this.imagePreview.set(null);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err.error?.message || 'Erro ao salvar produto');
      },
    });
  }

  toggleActive(): void {
    const product = this.product();
    if (!product) return;

    this.adminApi.updateProduct(this.slug(), product.id, { active: !product.active }).subscribe({
      next: (updated) => this.product.set(updated),
    });
  }

  confirmDelete(): void {
    if (confirm(`Tem certeza que deseja excluir "${this.product()?.name}"?`)) {
      this.adminApi.deleteProduct(this.slug(), this.productId()).subscribe({
        next: () => this.router.navigate(['/admin/blogs', this.slug()]),
      });
    }
  }

  // Links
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
    this.linkForm.reset({ currency: 'BRL', active: true, isBestPrice: false });
  }

  saveLink(): void {
    if (this.linkForm.invalid) return;

    this.savingLink.set(true);
    this.linkError.set(null);

    const formValue = this.linkForm.value;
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

      this.adminApi.updateProductLink(this.slug(), this.productId(), editing.id, request).subscribe({
        next: () => {
          this.savingLink.set(false);
          this.cancelEditLink();
          this.loadProduct();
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

      this.adminApi.addProductLink(this.slug(), this.productId(), request).subscribe({
        next: () => {
          this.savingLink.set(false);
          this.linkForm.reset({ currency: 'BRL', active: true, isBestPrice: false });
          this.loadProduct();
        },
        error: (err: any) => {
          this.savingLink.set(false);
          this.linkError.set(err.error?.message || 'Erro ao criar link');
        },
      });
    }
  }

  deleteLink(link: ProductLinkResponse): void {
    if (confirm('Tem certeza que deseja excluir este link?')) {
      this.adminApi.removeProductLink(this.slug(), this.productId(), link.id).subscribe({
        next: () => this.loadProduct(),
      });
    }
  }
}
