import { Component, inject, OnInit, signal, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApiService } from '../../../../core/services/admin-api.service';
import { 
  BlogResponse, 
  VariableResponse, 
  ProductResponse, 
  PostResponse,
  CreateProductRequest,
  CreatePostRequest,
  VariableRequest,
  BlogStatsResponse,
  ContactMessageResponse,
  CategoryResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest
} from '../../../../core/models';
import {
  BlogSettingsComponent,
  BlogVariablesComponent,
  BlogProductsComponent,
  BlogPostsComponent,
  BlogStatsComponent,
  BlogContactsComponent,
  BlogCategoriesComponent,
  VariableModalComponent,
  ProductModalComponent,
  PostModalComponent,
  ContactDetailModalComponent,
  DeleteBlogModalComponent,
  CategoryModalComponent
} from './components';

type Tab = 'overview' | 'settings' | 'variables' | 'products' | 'posts' | 'contacts' | 'categories';

interface Pagination {
  totalPages: number;
  totalElements: number;
  first: boolean;
  last: boolean;
}

@Component({
  selector: 'app-blog-detail',
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule, 
    RouterLink,
    BlogSettingsComponent,
    BlogVariablesComponent,
    BlogProductsComponent,
    BlogPostsComponent,
    BlogStatsComponent,
    BlogContactsComponent,
    BlogCategoriesComponent,
    VariableModalComponent,
    ProductModalComponent,
    PostModalComponent,
    ContactDetailModalComponent,
    DeleteBlogModalComponent,
    CategoryModalComponent
  ],
  templateUrl: './blog-detail.component.html',
  styleUrl: './blog-detail.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class BlogDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private adminApi = inject(AdminApiService);

  // Core state
  slug = signal<string>('');
  blog = signal<BlogResponse | null>(null);
  loading = signal(true);
  activeTab = signal<Tab>('overview');

  // Stats
  blogStats = signal<BlogStatsResponse | null>(null);
  loadingStats = signal(false);

  // Settings
  blogForm: FormGroup;
  savingSettings = signal(false);
  settingsError = signal<string | null>(null);
  settingsSuccess = signal<string | null>(null);

  // Variables
  variables = signal<VariableResponse[]>([]);
  loadingVariables = signal(false);
  showVariableModal = signal(false);
  editingVariable = signal<VariableResponse | null>(null);
  variableForm: FormGroup;
  savingVariable = signal(false);
  variableError = signal<string | null>(null);
  variableType = signal<'text' | 'color' | 'number' | 'url'>('text');

  // Products
  products = signal<ProductResponse[]>([]);
  loadingProducts = signal(false);
  pagination = signal<Pagination | null>(null);
  currentPage = signal(0);
  
  showProductModal = signal(false);
  productForm: FormGroup;
  savingProduct = signal(false);
  productError = signal<string | null>(null);
  uploadedImageId = signal<string | null>(null);
  imagePreview = signal<string | null>(null);

  // Posts
  posts = signal<PostResponse[]>([]);
  loadingPosts = signal(false);
  postsPagination = signal<Pagination | null>(null);
  postsCurrentPage = signal(0);
  
  showPostModal = signal(false);
  postForm: FormGroup;
  savingPost = signal(false);
  postError = signal<string | null>(null);

  // Contacts
  contacts = signal<ContactMessageResponse[]>([]);
  loadingContacts = signal(false);
  contactsPagination = signal<Pagination | null>(null);
  contactsCurrentPage = signal(0);
  contactsFilter = signal<string>('');
  pendingContactsCount = signal(0);
  
  showContactModal = signal(false);
  selectedContact = signal<ContactMessageResponse | null>(null);
  savingContact = signal(false);

  // Categories
  categories = signal<CategoryResponse[]>([]);
  loadingCategories = signal(false);
  showCategoryModal = signal(false);
  editingCategory = signal<CategoryResponse | null>(null);
  categoryForm: FormGroup;
  savingCategory = signal(false);
  categoryError = signal<string | null>(null);
  categoryImageId = signal<string | null>(null);
  categoryImagePreview = signal<string | null>(null);

  // Delete
  showDeleteModal = signal(false);
  deleting = signal(false);

  constructor() {
    this.blogForm = this.fb.group({
      name: ['', Validators.required],
      baseUrl: ['', [Validators.required, Validators.pattern(/^https?:\/\/.+/)]],
      status: ['ACTIVE']
    });

    this.variableForm = this.fb.group({
      key: ['', Validators.required],
      value: ['', Validators.required],
      description: ['']
    });

    this.productForm = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      brand: [''],
      imageUrl: [''],
      rating: [null]
    });

    this.postForm = this.fb.group({
      title: ['', Validators.required],
      slug: ['', Validators.required],
      excerpt: [''],
      content: ['', Validators.required]
    });

    this.categoryForm = this.fb.group({
      name: ['', Validators.required],
      slug: [''],
      description: [''],
      icon: [''],
      color: ['#667eea'],
      displayOrder: [0],
      active: [true],
      featured: [false],
      forPosts: [true],
      forProducts: [false]
    });
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const slug = params.get('slug');
      if (slug) {
        this.slug.set(slug);
        this.loadBlog();
        this.loadStats();
        this.loadProducts();
        this.loadPosts();
        this.loadContacts();
        this.loadPendingContactsCount();
        this.loadCategories();
      }
    });
  }

  // ===== Stats =====
  loadStats(): void {
    this.loadingStats.set(true);
    this.adminApi.getBlogStats(this.slug()).subscribe({
      next: (stats: BlogStatsResponse) => {
        this.blogStats.set(stats);
        this.loadingStats.set(false);
      },
      error: () => {
        this.loadingStats.set(false);
      }
    });
  }

  // ===== Blog =====
  loadBlog(): void {
    this.loading.set(true);
    this.adminApi.getBlog(this.slug()).subscribe({
      next: (blog: BlogResponse) => {
        this.blog.set(blog);
        this.blogForm.patchValue({
          name: blog.name,
          baseUrl: blog.baseUrl,
          status: blog.status
        });
        this.loading.set(false);
        this.loadVariables();
      },
      error: () => {
        this.loading.set(false);
        this.router.navigate(['/admin/blogs']);
      }
    });
  }

  saveBlog(): void {
    if (this.blogForm.invalid) return;
    this.savingSettings.set(true);
    this.settingsError.set(null);
    this.settingsSuccess.set(null);

    this.adminApi.updateBlog(this.slug(), this.blogForm.value).subscribe({
      next: (blog: BlogResponse) => {
        this.blog.set(blog);
        this.savingSettings.set(false);
        this.settingsSuccess.set('Configurações salvas com sucesso!');
        setTimeout(() => this.settingsSuccess.set(null), 3000);
      },
      error: (err: any) => {
        this.savingSettings.set(false);
        this.settingsError.set(err.error?.message || 'Erro ao salvar');
      }
    });
  }

  deleteBlog(): void {
    this.showDeleteModal.set(true);
  }

  confirmDeleteBlog(): void {
    this.deleting.set(true);
    this.adminApi.deleteBlog(this.slug()).subscribe({
      next: () => {
        this.deleting.set(false);
        this.router.navigate(['/admin/blogs']);
      },
      error: (err: any) => {
        this.deleting.set(false);
        alert(err.error?.message || 'Erro ao excluir blog');
      }
    });
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      'ACTIVE': 'Ativo',
      'INACTIVE': 'Inativo',
      'SUSPENDED': 'Suspenso'
    };
    return labels[status] || status;
  }

  // ===== Variables =====
  loadVariables(): void {
    const blog = this.blog();
    if (!blog) return;
    
    this.loadingVariables.set(true);
    this.adminApi.getBlogVariables(blog.id).subscribe({
      next: (vars: VariableResponse[]) => {
        this.variables.set(vars);
        this.loadingVariables.set(false);
      },
      error: () => this.loadingVariables.set(false)
    });
  }

  openVariableModal(variable?: VariableResponse): void {
    this.editingVariable.set(variable || null);
    this.variableError.set(null);
    if (variable) {
      this.variableForm.patchValue({
        key: variable.key,
        value: variable.value,
        description: variable.description || ''
      });
      this.variableType.set(
        this.isColor(variable.value) ? 'color' : 
        !isNaN(Number(variable.value)) ? 'number' :
        variable.value.startsWith('http') ? 'url' : 'text'
      );
    } else {
      this.variableForm.reset({ key: '', value: '', description: '' });
      this.variableType.set('text');
    }
    this.showVariableModal.set(true);
  }

  closeVariableModal(): void {
    this.showVariableModal.set(false);
    this.editingVariable.set(null);
  }

  saveVariable(): void {
    if (this.variableForm.invalid) return;
    this.savingVariable.set(true);
    this.variableError.set(null);

    const formValue = this.variableForm.value;
    const blog = this.blog();
    
    const request: VariableRequest = {
      key: formValue.key,
      value: formValue.value,
      scope: 'BLOG',
      blogId: blog?.id,
      description: formValue.description || undefined
    };

    this.adminApi.updateVariable(request).subscribe({
      next: () => {
        this.savingVariable.set(false);
        this.closeVariableModal();
        this.loadVariables();
      },
      error: (err: any) => {
        this.savingVariable.set(false);
        this.variableError.set(err.error?.message || 'Erro ao salvar');
      }
    });
  }

  deleteVariable(variable: VariableResponse): void {
    if (!confirm(`Excluir variável "${variable.key}"?`)) return;
    this.adminApi.deleteVariable(variable.id).subscribe({
      next: () => this.loadVariables(),
      error: (err: any) => alert(err.error?.message || 'Erro ao excluir')
    });
  }

  private isColor(value: string): boolean {
    return /^#([0-9A-F]{3}){1,2}$/i.test(value) || /^(rgb|hsl)a?\(/.test(value);
  }

  // ===== Products =====
  loadProducts(page: number = 0): void {
    this.loadingProducts.set(true);
    this.currentPage.set(page);
    this.adminApi.getProducts(this.slug(), page, 12).subscribe({
      next: (res) => {
        this.products.set(res.content || []);
        this.pagination.set({
          totalPages: res.totalPages || 1,
          totalElements: res.totalElements || 0,
          first: res.first ?? true,
          last: res.last ?? true
        });
        this.loadingProducts.set(false);
      },
      error: () => this.loadingProducts.set(false)
    });
  }

  openProductModal(): void {
    this.productError.set(null);
    this.uploadedImageId.set(null);
    this.imagePreview.set(null);
    this.productForm.reset();
    this.showProductModal.set(true);
  }

  closeProductModal(): void {
    this.showProductModal.set(false);
    this.uploadedImageId.set(null);
    this.imagePreview.set(null);
  }

  onImageSelected(file: File): void {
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

  removeImage(): void {
    this.uploadedImageId.set(null);
    this.imagePreview.set(null);
    this.productForm.patchValue({ imageUrl: '' });
  }

  saveProduct(): void {
    if (this.productForm.invalid) return;
    this.savingProduct.set(true);
    this.productError.set(null);

    const formValue = this.productForm.value;
    const request: CreateProductRequest = {
      name: formValue.name,
      description: formValue.description || undefined,
      imageUrl: this.uploadedImageId() ? undefined : (formValue.imageUrl || undefined),
      imageId: this.uploadedImageId() || undefined,
      brand: formValue.brand || undefined,
      rating: formValue.rating || undefined
    };

    this.adminApi.createProduct(this.slug(), request).subscribe({
      next: () => {
        this.savingProduct.set(false);
        this.closeProductModal();
        this.loadProducts();
      },
      error: (err: any) => {
        this.savingProduct.set(false);
        this.productError.set(err.error?.message || 'Erro ao criar produto');
      }
    });
  }

  // ===== Posts =====
  loadPosts(page: number = 0): void {
    this.loadingPosts.set(true);
    this.postsCurrentPage.set(page);
    this.adminApi.getPosts(this.slug(), page, 12).subscribe({
      next: (res) => {
        this.posts.set(res.content || []);
        this.postsPagination.set({
          totalPages: res.totalPages || 1,
          totalElements: res.totalElements || 0,
          first: res.first ?? true,
          last: res.last ?? true
        });
        this.loadingPosts.set(false);
      },
      error: () => this.loadingPosts.set(false)
    });
  }

  openPostModal(): void {
    this.postError.set(null);
    this.postForm.reset();
    this.showPostModal.set(true);
  }

  closePostModal(): void {
    this.showPostModal.set(false);
  }

  savePost(): void {
    if (this.postForm.invalid) return;
    this.savingPost.set(true);
    this.postError.set(null);

    const formValue = this.postForm.value;
    const request: CreatePostRequest = {
      title: formValue.title,
      slug: formValue.slug,
      content: formValue.content,
      excerpt: formValue.excerpt || undefined
    };

    this.adminApi.createPost(this.slug(), request).subscribe({
      next: () => {
        this.savingPost.set(false);
        this.closePostModal();
        this.loadPosts();
      },
      error: (err: any) => {
        this.savingPost.set(false);
        this.postError.set(err.error?.message || 'Erro ao criar post');
      }
    });
  }

  // ===== Contacts =====
  loadContacts(page: number = 0): void {
    this.loadingContacts.set(true);
    this.contactsCurrentPage.set(page);
    const status = this.contactsFilter() || undefined;
    this.adminApi.getContactMessages(this.slug(), page, 12, status).subscribe({
      next: (res) => {
        this.contacts.set(res.content || []);
        this.contactsPagination.set({
          totalPages: res.totalPages || 1,
          totalElements: res.totalElements || 0,
          first: res.first ?? true,
          last: res.last ?? true
        });
        this.loadingContacts.set(false);
      },
      error: () => this.loadingContacts.set(false)
    });
  }

  loadPendingContactsCount(): void {
    this.adminApi.countPendingContactMessages(this.slug()).subscribe({
      next: (res) => this.pendingContactsCount.set(res.count),
      error: () => {}
    });
  }

  onContactsFilterChange(status: string): void {
    this.contactsFilter.set(status);
    this.loadContacts(0);
  }

  viewContact(contact: ContactMessageResponse): void {
    this.selectedContact.set(contact);
    this.showContactModal.set(true);
  }

  closeContactModal(): void {
    this.showContactModal.set(false);
    this.selectedContact.set(null);
  }

  saveContactUpdate(updates: { status?: string; adminNotes?: string }): void {
    const contact = this.selectedContact();
    if (!contact) return;
    
    this.savingContact.set(true);
    this.adminApi.updateContactMessage(this.slug(), contact.id, updates).subscribe({
      next: () => {
        this.savingContact.set(false);
        this.closeContactModal();
        this.loadContacts(this.contactsCurrentPage());
        this.loadPendingContactsCount();
      },
      error: (err: any) => {
        this.savingContact.set(false);
        alert(err.error?.message || 'Erro ao atualizar mensagem');
      }
    });
  }

  deleteContact(contact: ContactMessageResponse): void {
    if (!confirm(`Excluir mensagem de "${contact.name}"?`)) return;
    this.adminApi.deleteContactMessage(this.slug(), contact.id).subscribe({
      next: () => {
        this.loadContacts(this.contactsCurrentPage());
        this.loadPendingContactsCount();
      },
      error: (err: any) => alert(err.error?.message || 'Erro ao excluir')
    });
  }

  // ===== Categories =====
  loadCategories(): void {
    this.loadingCategories.set(true);
    this.adminApi.getCategories(this.slug()).subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loadingCategories.set(false);
      },
      error: () => {
        this.loadingCategories.set(false);
      }
    });
  }

  openCategoryModal(category?: CategoryResponse): void {
    this.categoryError.set(null);
    this.categoryImageId.set(null);
    this.categoryImagePreview.set(null);

    if (category) {
      this.editingCategory.set(category);
      this.categoryForm.patchValue({
        name: category.name,
        slug: category.slug,
        description: category.description || '',
        icon: category.icon || '',
        color: category.color || '#667eea',
        displayOrder: category.displayOrder,
        active: category.active,
        featured: category.featured,
        forPosts: category.forPosts,
        forProducts: category.forProducts
      });
      if (category.imageId) {
        this.categoryImageId.set(category.imageId);
        this.categoryImagePreview.set(category.imageUrl);
      }
    } else {
      this.editingCategory.set(null);
      this.categoryForm.reset({
        name: '',
        slug: '',
        description: '',
        icon: '',
        color: '#667eea',
        displayOrder: 0,
        active: true,
        featured: false,
        forPosts: true,
        forProducts: false
      });
    }

    this.showCategoryModal.set(true);
  }

  closeCategoryModal(): void {
    this.showCategoryModal.set(false);
    this.editingCategory.set(null);
    this.categoryError.set(null);
    this.categoryImageId.set(null);
    this.categoryImagePreview.set(null);
  }

  onCategoryImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      // Preview local
      const reader = new FileReader();
      reader.onload = (e) => {
        this.categoryImagePreview.set(e.target?.result as string);
      };
      reader.readAsDataURL(file);

      // Upload
      this.adminApi.uploadFile(file).subscribe({
        next: (response) => {
          this.categoryImageId.set(response.fileId);
        },
        error: (err) => {
          this.categoryError.set('Erro ao fazer upload da imagem');
          this.categoryImagePreview.set(null);
        }
      });
    }
  }

  removeCategoryImage(): void {
    this.categoryImageId.set(null);
    this.categoryImagePreview.set(null);
  }

  saveCategory(): void {
    if (this.categoryForm.invalid) return;

    this.savingCategory.set(true);
    this.categoryError.set(null);

    const formValue = this.categoryForm.value;
    const editing = this.editingCategory();

    if (editing) {
      const request: UpdateCategoryRequest = {
        name: formValue.name,
        slug: formValue.slug || undefined,
        description: formValue.description || undefined,
        icon: formValue.icon || undefined,
        color: formValue.color || undefined,
        displayOrder: formValue.displayOrder,
        active: formValue.active,
        featured: formValue.featured,
        forPosts: formValue.forPosts,
        forProducts: formValue.forProducts,
        imageId: this.categoryImageId() || undefined
      };

      this.adminApi.updateCategory(this.slug(), editing.id, request).subscribe({
        next: () => {
          this.savingCategory.set(false);
          this.closeCategoryModal();
          this.loadCategories();
        },
        error: (err) => {
          this.savingCategory.set(false);
          this.categoryError.set(err.error?.message || 'Erro ao atualizar categoria');
        }
      });
    } else {
      const request: CreateCategoryRequest = {
        name: formValue.name,
        slug: formValue.slug || undefined,
        description: formValue.description || undefined,
        icon: formValue.icon || undefined,
        color: formValue.color || undefined,
        displayOrder: formValue.displayOrder,
        active: formValue.active,
        featured: formValue.featured,
        forPosts: formValue.forPosts,
        forProducts: formValue.forProducts,
        imageId: this.categoryImageId() || undefined
      };

      this.adminApi.createCategory(this.slug(), request).subscribe({
        next: () => {
          this.savingCategory.set(false);
          this.closeCategoryModal();
          this.loadCategories();
        },
        error: (err) => {
          this.savingCategory.set(false);
          this.categoryError.set(err.error?.message || 'Erro ao criar categoria');
        }
      });
    }
  }

  deleteCategory(category: CategoryResponse): void {
    if (!confirm(`Excluir a categoria "${category.name}"?`)) return;
    
    this.adminApi.deleteCategory(this.slug(), category.id).subscribe({
      next: () => {
        this.loadCategories();
      },
      error: (err) => {
        alert(err.error?.message || 'Erro ao excluir categoria');
      }
    });
  }
}
