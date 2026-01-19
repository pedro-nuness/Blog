import { Component, inject, OnInit, OnDestroy, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PublicApiService, BlogThemeService, SeoService } from '../../../core/services';
import { PageResponse, PostSummaryResponse, CategoryResponse } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { PostCardComponent } from '../post-card/post-card.component';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, PostCardComponent, FormsModule],
  template: `
    <div class="search-page">
      <!-- Search Header -->
      <section class="search-header">
        <div class="container">
          <div class="search-box">
            <span class="material-symbols-outlined search-icon">search</span>
            <input 
              type="text" 
              [(ngModel)]="searchQuery"
              (ngModelChange)="onSearchChange()"
              (keyup.enter)="performSearch()"
              placeholder="O que você está procurando?"
              class="search-input"
            />
            @if (searchQuery()) {
              <button class="clear-btn" (click)="clearSearch()">
                <span class="material-symbols-outlined">close</span>
              </button>
            }
            <button class="search-btn" (click)="performSearch()">
              Buscar
            </button>
          </div>
        </div>
      </section>

      <div class="container">
        <div class="search-layout">
          <!-- Filters Sidebar -->
          <aside class="filters-sidebar">
            <div class="filters-header">
              <h3>
                <span class="material-symbols-outlined">filter_list</span>
                Filtros
              </h3>
              @if (selectedCategoryId()) {
                <button class="clear-filters" (click)="clearFilters()">Limpar</button>
              }
            </div>

            <!-- Category Filters -->
            @if (postCategories().length > 0) {
              <div class="filter-section">
                <h4>Categorias de Posts</h4>
                <div class="filter-options">
                  @for (category of postCategories(); track category.id) {
                    <label class="filter-option" [class.active]="selectedCategoryId() === category.id">
                      <input 
                        type="radio" 
                        name="category"
                        [value]="category.id"
                        [checked]="selectedCategoryId() === category.id"
                        (change)="selectCategory(category)"
                      />
                      <span class="option-content">
                        @if (category.imageId) {
                          <img [src]="getImageUrl(category.imageId)" [alt]="category.name" class="option-image" />
                        } @else {
                          <span class="material-symbols-outlined option-icon" [style.color]="category.color || 'var(--primary-color)'">
                            {{ category.icon || 'folder' }}
                          </span>
                        }
                        <span class="option-name">{{ category.name }}</span>
                        @if (category.postCount && category.postCount > 0) {
                          <span class="option-count">{{ category.postCount }}</span>
                        }
                      </span>
                    </label>
                  }
                </div>
              </div>
            }

            @if (productCategories().length > 0) {
              <div class="filter-section">
                <h4>Categorias de Produtos</h4>
                <div class="filter-options">
                  @for (category of productCategories(); track category.id) {
                    <label class="filter-option" [class.active]="selectedCategoryId() === category.id">
                      <input 
                        type="radio" 
                        name="category"
                        [value]="category.id"
                        [checked]="selectedCategoryId() === category.id"
                        (change)="selectCategory(category)"
                      />
                      <span class="option-content">
                        @if (category.imageId) {
                          <img [src]="getImageUrl(category.imageId)" [alt]="category.name" class="option-image" />
                        } @else {
                          <span class="material-symbols-outlined option-icon" [style.color]="category.color || 'var(--secondary-color)'">
                            {{ category.icon || 'shopping_bag' }}
                          </span>
                        }
                        <span class="option-name">{{ category.name }}</span>
                        @if (category.postCount && category.postCount > 0) {
                          <span class="option-count">{{ category.postCount }}</span>
                        }
                      </span>
                    </label>
                  }
                </div>
              </div>
            }
          </aside>

          <!-- Results Area -->
          <main class="results-area">
            <!-- Results Header -->
            <div class="results-header">
              <div class="results-info">
                @if (loading()) {
                  <span class="loading-text">Buscando...</span>
                } @else if (currentQuery() || selectedCategory()) {
                  <h2>
                    @if (selectedCategory()) {
                      <span class="material-symbols-outlined" [style.color]="selectedCategory()!.color || 'var(--primary-color)'">
                        {{ selectedCategory()!.icon || 'folder' }}
                      </span>
                      {{ selectedCategory()!.name }}
                    } @else {
                      Resultados para "{{ currentQuery() }}"
                    }
                  </h2>
                  <span class="results-count">{{ pagination()?.totalElements || 0 }} posts encontrados</span>
                } @else {
                  <h2>Explore nossos posts</h2>
                  <span class="results-count">{{ pagination()?.totalElements || 0 }} posts disponíveis</span>
                }
              </div>

              <!-- Mobile Filter Toggle -->
              <button class="mobile-filter-btn" (click)="toggleMobileFilters()">
                <span class="material-symbols-outlined">filter_list</span>
                Filtros
                @if (selectedCategoryId()) {
                  <span class="filter-badge">1</span>
                }
              </button>
            </div>

            <!-- Active Filters -->
            @if (selectedCategory()) {
              <div class="active-filters">
                <span class="filter-tag" [style.--tag-color]="selectedCategory()!.color || 'var(--primary-color)'">
                  {{ selectedCategory()!.name }}
                  <button (click)="clearFilters()">
                    <span class="material-symbols-outlined">close</span>
                  </button>
                </span>
              </div>
            }

            @if (loading()) {
              <div class="loading-state">
                <div class="spinner"></div>
                <p>Carregando resultados...</p>
              </div>
            } @else if (posts().length === 0) {
              <div class="empty-state">
                <span class="material-symbols-outlined">search_off</span>
                <h3>Nenhum resultado encontrado</h3>
                @if (currentQuery()) {
                  <p>Não encontramos posts para "{{ currentQuery() }}".</p>
                } @else if (selectedCategory()) {
                  <p>Não há posts na categoria "{{ selectedCategory()!.name }}".</p>
                } @else {
                  <p>Não há posts disponíveis no momento.</p>
                }
                <button class="reset-btn" (click)="clearAll()">
                  <span class="material-symbols-outlined">refresh</span>
                  Limpar busca
                </button>
              </div>
            } @else {
              <!-- Results Grid -->
              <div class="results-grid">
                @for (post of posts(); track post.id) {
                  <app-post-card [post]="post" [blogSlug]="blogSlug()" />
                }
              </div>

              <!-- Pagination -->
              @if (pagination() && pagination()!.totalPages > 1) {
                <nav class="pagination" aria-label="Navegação de páginas">
                  <button 
                    class="pagination-btn"
                    [disabled]="pagination()!.first" 
                    (click)="goToPage(currentPage() - 1)">
                    <span class="material-symbols-outlined">chevron_left</span>
                    Anterior
                  </button>

                  <div class="pagination-pages">
                    @for (page of visiblePages(); track page) {
                      @if (page === -1) {
                        <span class="pagination-ellipsis">...</span>
                      } @else {
                        <button 
                          class="page-btn"
                          [class.active]="page === currentPage()"
                          (click)="goToPage(page)">
                          {{ page + 1 }}
                        </button>
                      }
                    }
                  </div>

                  <button 
                    class="pagination-btn"
                    [disabled]="pagination()!.last" 
                    (click)="goToPage(currentPage() + 1)">
                    Próxima
                    <span class="material-symbols-outlined">chevron_right</span>
                  </button>
                </nav>
              }
            }
          </main>
        </div>
      </div>

      <!-- Mobile Filters Overlay -->
      @if (showMobileFilters()) {
        <div class="mobile-filters-overlay" (click)="toggleMobileFilters()">
          <div class="mobile-filters-panel" (click)="$event.stopPropagation()">
            <div class="mobile-filters-header">
              <h3>Filtros</h3>
              <button (click)="toggleMobileFilters()">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
            <div class="mobile-filters-body">
              @if (postCategories().length > 0) {
                <div class="filter-section">
                  <h4>Categorias de Posts</h4>
                  <div class="filter-options">
                    @for (category of postCategories(); track category.id) {
                      <label class="filter-option" [class.active]="selectedCategoryId() === category.id">
                        <input 
                          type="radio" 
                          name="mobile-category"
                          [value]="category.id"
                          [checked]="selectedCategoryId() === category.id"
                          (change)="selectCategory(category); toggleMobileFilters()"
                        />
                        <span class="option-content">
                          <span class="material-symbols-outlined option-icon" [style.color]="category.color || 'var(--primary-color)'">
                            {{ category.icon || 'folder' }}
                          </span>
                          <span class="option-name">{{ category.name }}</span>
                        </span>
                      </label>
                    }
                  </div>
                </div>
              }

              @if (productCategories().length > 0) {
                <div class="filter-section">
                  <h4>Categorias de Produtos</h4>
                  <div class="filter-options">
                    @for (category of productCategories(); track category.id) {
                      <label class="filter-option" [class.active]="selectedCategoryId() === category.id">
                        <input 
                          type="radio" 
                          name="mobile-category"
                          [value]="category.id"
                          [checked]="selectedCategoryId() === category.id"
                          (change)="selectCategory(category); toggleMobileFilters()"
                        />
                        <span class="option-content">
                          <span class="material-symbols-outlined option-icon" [style.color]="category.color || 'var(--secondary-color)'">
                            {{ category.icon || 'shopping_bag' }}
                          </span>
                          <span class="option-name">{{ category.name }}</span>
                        </span>
                      </label>
                    }
                  </div>
                </div>
              }
            </div>
            <div class="mobile-filters-footer">
              <button class="clear-btn" (click)="clearFilters(); toggleMobileFilters()">Limpar filtros</button>
              <button class="apply-btn" (click)="toggleMobileFilters()">Ver resultados</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    .search-page {
      min-height: 100vh;
      background: var(--background-color, #f8f9fa);
    }

    .container {
      max-width: var(--container-max-width, 1280px);
      margin: 0 auto;
      padding: 0 var(--spacing-lg, 1.5rem);
    }

    /* Search Header */
    .search-header {
      background: var(--gradient-primary, linear-gradient(135deg, var(--primary-color, #667eea) 0%, var(--secondary-color, #764ba2) 100%));
      padding: var(--spacing-xl, 2rem) 0;
    }

    .search-box {
      display: flex;
      align-items: center;
      background: white;
      border-radius: 60px;
      padding: 0.5rem 0.5rem 0.5rem 1.5rem;
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
      max-width: 700px;
      margin: 0 auto;
    }

    .search-icon {
      color: var(--text-muted, #888);
      font-size: 1.5rem;
      margin-right: 0.75rem;
    }

    .search-input {
      flex: 1;
      border: none;
      outline: none;
      font-size: 1.1rem;
      color: var(--text-color, #1a1a2e);
      background: transparent;

      &::placeholder {
        color: var(--text-muted, #aaa);
      }
    }

    .clear-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border: none;
      background: var(--background-color, #f0f0f0);
      border-radius: 50%;
      cursor: pointer;
      color: var(--text-secondary, #666);
      margin-right: 0.5rem;
      transition: all 0.2s;

      &:hover {
        background: var(--error-color, #dc3545);
        color: white;
      }
    }

    .search-btn {
      padding: 0.875rem 2rem;
      background: var(--primary-color, #667eea);
      color: white;
      border: none;
      border-radius: 50px;
      font-weight: 700;
      font-size: 1rem;
      cursor: pointer;
      transition: all 0.2s;

      &:hover {
        background: var(--secondary-color, #764ba2);
        transform: scale(1.02);
      }
    }

    /* Search Layout */
    .search-layout {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: var(--spacing-xl, 2rem);
      padding: var(--spacing-xl, 2rem) 0;
    }

    /* Filters Sidebar */
    .filters-sidebar {
      background: var(--surface-color, white);
      border-radius: 16px;
      padding: var(--spacing-lg, 1.5rem);
      height: fit-content;
      position: sticky;
      top: var(--spacing-lg, 1.5rem);
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
    }

    .filters-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--spacing-lg, 1.5rem);
      padding-bottom: var(--spacing-md, 1rem);
      border-bottom: 1px solid var(--border-color, #e8e8e8);

      h3 {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 1.1rem;
        font-weight: 700;
        color: var(--text-color, #1a1a2e);
        margin: 0;

        span {
          font-size: 1.25rem;
        }
      }

      .clear-filters {
        background: none;
        border: none;
        color: var(--primary-color, #667eea);
        font-size: 0.85rem;
        font-weight: 600;
        cursor: pointer;
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        transition: background 0.2s;

        &:hover {
          background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
        }
      }
    }

    .filter-section {
      margin-bottom: var(--spacing-lg, 1.5rem);

      &:last-child {
        margin-bottom: 0;
      }

      h4 {
        font-size: 0.85rem;
        font-weight: 700;
        color: var(--text-secondary, #666);
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin: 0 0 var(--spacing-md, 1rem);
      }
    }

    .filter-options {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .filter-option {
      display: block;
      cursor: pointer;

      input {
        display: none;
      }

      .option-content {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.75rem;
        border-radius: 10px;
        transition: all 0.2s;
        border: 2px solid transparent;
      }

      &:hover .option-content {
        background: var(--background-color, #f8f9fa);
      }

      &.active .option-content {
        background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
        border-color: var(--primary-color, #667eea);
      }

      .option-image {
        width: 32px;
        height: 32px;
        border-radius: 8px;
        object-fit: cover;
      }

      .option-icon {
        font-size: 1.5rem;
      }

      .option-name {
        flex: 1;
        font-weight: 500;
        color: var(--text-color, #1a1a2e);
      }

      .option-count {
        font-size: 0.8rem;
        color: var(--text-muted, #888);
        background: var(--background-color, #f0f0f0);
        padding: 0.2rem 0.6rem;
        border-radius: 50px;
      }
    }

    /* Results Area */
    .results-area {
      min-height: 400px;
    }

    .results-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: var(--spacing-lg, 1.5rem);
      flex-wrap: wrap;
      gap: 1rem;
    }

    .results-info {
      h2 {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 1.5rem;
        font-weight: 700;
        color: var(--text-color, #1a1a2e);
        margin: 0 0 0.25rem;

        span {
          font-size: 1.5rem;
        }
      }

      .results-count {
        font-size: 0.9rem;
        color: var(--text-muted, #888);
      }

      .loading-text {
        font-size: 1rem;
        color: var(--text-muted, #888);
      }
    }

    .mobile-filter-btn {
      display: none;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.25rem;
      background: var(--surface-color, white);
      border: 1px solid var(--border-color, #e0e0e0);
      border-radius: 10px;
      font-weight: 600;
      color: var(--text-color, #1a1a2e);
      cursor: pointer;
      position: relative;

      .filter-badge {
        position: absolute;
        top: -6px;
        right: -6px;
        width: 20px;
        height: 20px;
        background: var(--primary-color, #667eea);
        color: white;
        border-radius: 50%;
        font-size: 0.7rem;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    }

    .active-filters {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: var(--spacing-lg, 1.5rem);
    }

    .filter-tag {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 0.75rem;
      background: var(--tag-color, var(--primary-color));
      color: white;
      border-radius: 50px;
      font-size: 0.85rem;
      font-weight: 600;

      button {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        background: rgba(255, 255, 255, 0.2);
        border: none;
        border-radius: 50%;
        color: white;
        cursor: pointer;
        transition: background 0.2s;

        &:hover {
          background: rgba(255, 255, 255, 0.4);
        }

        span {
          font-size: 0.9rem;
        }
      }
    }

    .results-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: var(--spacing-lg, 1.5rem);
    }

    /* Loading & Empty States */
    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--spacing-xxl, 4rem);

      .spinner {
        width: 50px;
        height: 50px;
        border: 4px solid var(--border-color, #e0e0e0);
        border-top-color: var(--primary-color, #667eea);
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }

      p {
        margin-top: var(--spacing-md, 1rem);
        color: var(--text-muted, #888);
      }
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .empty-state {
      text-align: center;
      padding: var(--spacing-xxl, 4rem) var(--spacing-xl, 2rem);
      background: var(--surface-color, white);
      border-radius: 16px;

      span {
        font-size: 4rem;
        color: var(--text-muted, #888);
        opacity: 0.4;
      }

      h3 {
        font-size: 1.25rem;
        margin: var(--spacing-md, 1rem) 0 0.5rem;
        color: var(--text-color, #1a1a2e);
      }

      p {
        color: var(--text-muted, #888);
        margin: 0 0 var(--spacing-lg, 1.5rem);
      }

      .reset-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.75rem 1.5rem;
        background: var(--primary-color, #667eea);
        color: white;
        border: none;
        border-radius: 50px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;

        &:hover {
          background: var(--secondary-color, #764ba2);
          transform: translateY(-2px);
        }
      }
    }

    /* Pagination */
    .pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: var(--spacing-md, 1rem);
      margin-top: var(--spacing-xl, 2rem);
      flex-wrap: wrap;
    }

    .pagination-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.75rem 1.25rem;
      background: var(--surface-color, white);
      border: 1px solid var(--border-color, #e0e0e0);
      border-radius: 10px;
      cursor: pointer;
      color: var(--text-color, #1a1a2e);
      font-weight: 600;
      transition: all 0.2s;

      &:hover:not(:disabled) {
        background: var(--primary-color, #667eea);
        border-color: var(--primary-color, #667eea);
        color: white;
      }

      &:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }

      span {
        font-size: 1.25rem;
      }
    }

    .pagination-pages {
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }

    .page-btn {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--surface-color, white);
      border: 1px solid var(--border-color, #e0e0e0);
      border-radius: 10px;
      cursor: pointer;
      font-weight: 600;
      color: var(--text-color, #1a1a2e);
      transition: all 0.2s;

      &:hover {
        border-color: var(--primary-color, #667eea);
        color: var(--primary-color, #667eea);
      }

      &.active {
        background: var(--primary-color, #667eea);
        border-color: var(--primary-color, #667eea);
        color: white;
      }
    }

    .pagination-ellipsis {
      padding: 0 0.5rem;
      color: var(--text-muted, #888);
    }

    /* Mobile Filters Overlay */
    .mobile-filters-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: 1000;
      display: flex;
      justify-content: flex-end;
    }

    .mobile-filters-panel {
      width: 320px;
      max-width: 90vw;
      background: var(--surface-color, white);
      height: 100%;
      display: flex;
      flex-direction: column;
      animation: slideIn 0.3s ease;
    }

    @keyframes slideIn {
      from {
        transform: translateX(100%);
      }
      to {
        transform: translateX(0);
      }
    }

    .mobile-filters-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--spacing-lg, 1.5rem);
      border-bottom: 1px solid var(--border-color, #e8e8e8);

      h3 {
        font-size: 1.25rem;
        font-weight: 700;
        margin: 0;
      }

      button {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        background: none;
        border: none;
        cursor: pointer;
        color: var(--text-color, #1a1a2e);
      }
    }

    .mobile-filters-body {
      flex: 1;
      overflow-y: auto;
      padding: var(--spacing-lg, 1.5rem);
    }

    .mobile-filters-footer {
      display: flex;
      gap: 1rem;
      padding: var(--spacing-lg, 1.5rem);
      border-top: 1px solid var(--border-color, #e8e8e8);

      button {
        flex: 1;
        padding: 0.875rem;
        border-radius: 10px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
      }

      .clear-btn {
        background: var(--background-color, #f0f0f0);
        border: none;
        color: var(--text-color, #1a1a2e);

        &:hover {
          background: var(--border-color, #e0e0e0);
        }
      }

      .apply-btn {
        background: var(--primary-color, #667eea);
        border: none;
        color: white;

        &:hover {
          background: var(--secondary-color, #764ba2);
        }
      }
    }

    /* Responsive */
    @media (max-width: 1024px) {
      .search-layout {
        grid-template-columns: 1fr;
      }

      .filters-sidebar {
        display: none;
      }

      .mobile-filter-btn {
        display: flex;
      }
    }

    @media (max-width: 768px) {
      .search-box {
        flex-wrap: wrap;
        border-radius: 16px;
        padding: 0.75rem;
        gap: 0.5rem;
      }

      .search-input {
        flex: 1 1 100%;
        order: 1;
        margin: 0;
        padding-left: 0;
      }

      .search-icon {
        order: 0;
      }

      .clear-btn {
        order: 2;
        margin-right: 0;
      }

      .search-btn {
        order: 3;
        flex: 1 1 100%;
        margin-top: 0.5rem;
      }

      .results-header {
        flex-direction: column;
        align-items: flex-start;
      }

      .results-grid {
        grid-template-columns: 1fr;
      }

      .pagination {
        flex-direction: column;
      }

      .pagination-pages {
        order: -1;
      }
    }
  `,
})
export class SearchComponent implements OnInit {
  private readonly publicApi = inject(PublicApiService);
  private readonly blogTheme = inject(BlogThemeService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // Blog config from centralized service
  readonly blogSlug = this.blogTheme.blogSlug;
  readonly posts = signal<PostSummaryResponse[]>([]);
  readonly categories = signal<CategoryResponse[]>([]);
  readonly pagination = signal<PageResponse<PostSummaryResponse> | null>(null);
  readonly currentPage = signal(0);
  readonly loading = signal(true);
  readonly searchQuery = signal('');
  readonly currentQuery = signal('');
  readonly selectedCategoryId = signal<string | null>(null);
  readonly selectedCategory = signal<CategoryResponse | null>(null);
  readonly showMobileFilters = signal(false);

  readonly postCategories = computed(() => 
    this.categories().filter(c => c.forPosts && c.active)
      .sort((a, b) => a.displayOrder - b.displayOrder)
  );

  readonly productCategories = computed(() => 
    this.categories().filter(c => c.forProducts && !c.forPosts && c.active)
      .sort((a, b) => a.displayOrder - b.displayOrder)
  );

  readonly visiblePages = computed(() => {
    const total = this.pagination()?.totalPages || 0;
    const current = this.currentPage();
    const pages: number[] = [];

    if (total <= 7) {
      for (let i = 0; i < total; i++) pages.push(i);
    } else {
      pages.push(0);
      if (current > 3) pages.push(-1); // ellipsis
      
      const start = Math.max(1, current - 1);
      const end = Math.min(total - 2, current + 1);
      
      for (let i = start; i <= end; i++) pages.push(i);
      
      if (current < total - 4) pages.push(-1); // ellipsis
      pages.push(total - 1);
    }

    return pages;
  });

  private readonly seo = inject(SeoService);

  ngOnInit(): void {
    this.loadCategories();
    // Theme is already applied via APP_INITIALIZER

    // Handle query params
    this.route.queryParams.subscribe(params => {
      if (params['q']) {
        this.searchQuery.set(params['q']);
        this.currentQuery.set(params['q']);
      }
      if (params['categoryId']) {
        this.selectedCategoryId.set(params['categoryId']);
      }
      if (params['page']) {
        this.currentPage.set(parseInt(params['page'], 10));
      }
      this.search();
      this.applySeo();
    });
  }

  ngOnDestroy(): void {
    this.seo.clearSchemas();
  }

  private applySeo(): void {
    const query = this.currentQuery();
    const category = this.selectedCategory();
    
    let title = 'Buscar';
    let description = 'Encontre os melhores conte\u00fados em nosso blog';
    
    if (query) {
      title = `Resultados para "${query}"`;
      description = `Encontre posts sobre ${query} em nosso blog`;
    } else if (category) {
      title = category.name;
      description = category.description || `Posts da categoria ${category.name}`;
    }
    
    this.seo.updateMetaTags({
      title,
      description,
      type: 'website',
      noIndex: !!query, // Don't index search result pages with queries
      canonicalUrl: '/buscar'
    });
    
    // Breadcrumb schema
    const breadcrumbs: Array<{ name: string; url?: string }> = [{ name: 'In\u00edcio', url: '/' }];
    if (category) {
      breadcrumbs.push({ name: category.name });
    } else {
      breadcrumbs.push({ name: 'Buscar' });
    }
    this.seo.setBreadcrumbSchema(breadcrumbs);
  }

  loadCategories(): void {
    this.publicApi.getCategories(this.blogSlug()).subscribe({
      next: (categories) => {
        this.categories.set(categories);
        // Set selected category object if we have an ID
        if (this.selectedCategoryId()) {
          const cat = categories.find(c => c.id === this.selectedCategoryId());
          if (cat) this.selectedCategory.set(cat);
        }
      },
    });
  }

  search(): void {
    this.loading.set(true);
    
    // Use domain-based API
    this.publicApi.searchPostsByDomain({
      q: this.currentQuery() || undefined,
      categoryId: this.selectedCategoryId() || undefined,
      page: this.currentPage(),
      size: 12
    }).subscribe({
      next: (response) => {
        this.posts.set(response.content);
        this.pagination.set(response);
        this.loading.set(false);
      },
      error: () => {
        // Fallback to slug-based
        this.publicApi.searchPosts(this.blogSlug(), {
          q: this.currentQuery() || undefined,
          categoryId: this.selectedCategoryId() || undefined,
          page: this.currentPage(),
          size: 12
        }).subscribe({
          next: (response) => {
            this.posts.set(response.content);
            this.pagination.set(response);
            this.loading.set(false);
          },
          error: () => this.loading.set(false)
        });
      }
    });
  }

  onSearchChange(): void {
    // Just update the input, don't search yet
  }

  performSearch(): void {
    this.currentQuery.set(this.searchQuery());
    this.currentPage.set(0);
    this.updateUrl();
  }

  selectCategory(category: CategoryResponse): void {
    this.selectedCategoryId.set(category.id);
    this.selectedCategory.set(category);
    this.currentPage.set(0);
    this.updateUrl();
  }

  clearFilters(): void {
    this.selectedCategoryId.set(null);
    this.selectedCategory.set(null);
    this.currentPage.set(0);
    this.updateUrl();
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.currentQuery.set('');
    this.currentPage.set(0);
    this.updateUrl();
  }

  clearAll(): void {
    this.searchQuery.set('');
    this.currentQuery.set('');
    this.selectedCategoryId.set(null);
    this.selectedCategory.set(null);
    this.currentPage.set(0);
    this.updateUrl();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    this.updateUrl();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleMobileFilters(): void {
    this.showMobileFilters.set(!this.showMobileFilters());
  }

  private updateUrl(): void {
    const queryParams: Record<string, string | undefined> = {};
    
    if (this.currentQuery()) {
      queryParams['q'] = this.currentQuery();
    }
    if (this.selectedCategoryId()) {
      queryParams['categoryId'] = this.selectedCategoryId()!;
    }
    if (this.currentPage() > 0) {
      queryParams['page'] = this.currentPage().toString();
    }

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: ''
    });

    this.search();
  }

  getImageUrl(fileId: string): string {
    return `${environment.apiUrl}/api/v1/files/${fileId}/download`;
  }
}
