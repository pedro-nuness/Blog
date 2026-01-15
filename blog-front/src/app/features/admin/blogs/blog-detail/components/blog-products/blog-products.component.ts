import { Component, input, output, ViewEncapsulation } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProductResponse } from '../../../../../../core/models';
import { environment } from '../../../../../../../environments/environment';

interface Pagination {
  totalPages: number;
  totalElements: number;
  first: boolean;
  last: boolean;
}

@Component({
  selector: 'app-blog-products',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="products-tab">
      <div class="tab-header">
        <div>
          <h3>Produtos</h3>
          <p>Gerencie os produtos de afiliado deste blog</p>
        </div>
        <div class="header-actions">
          <button class="btn-add" (click)="add.emit()">+ Novo Produto</button>
        </div>
      </div>
      @if (loading()) {
        <div class="loading-small">
          <div class="spinner"></div>
        </div>
      } @else {
        <div class="products-section">
          <table class="products-table">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Marca</th>
                <th>Links</th>
                <th>Melhor Preço</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (product of products(); track product.id) {
                <tr [class.inactive]="!product.active">
                  <td class="product-cell">
                    <a [routerLink]="['/admin/blogs', slug(), 'products', product.id]" class="product-link">
                      <div class="product-thumb">
                        @if (product.imageUrl || product.imageId) {
                          <img [src]="getImageUrl(product)" [alt]="product.name" />
                        } @else {
                          <span class="no-thumb material-symbols-outlined">inventory_2</span>
                        }
                      </div>
                      <span class="product-name">{{ product.name }}</span>
                    </a>
                  </td>
                  <td class="brand-cell">
                    @if (product.brand) {
                      {{ product.brand }}
                    } @else {
                      <span class="empty-value">-</span>
                    }
                  </td>
                  <td class="links-cell">
                    @if (product.links && product.links.length > 0) {
                      <div class="links-badges">
                        @for (link of product.links.slice(0, 3); track link.id) {
                          <span class="link-badge" [style.background-color]="link.store.color || '#667eea'" [title]="link.store.name">
                            {{ link.store.name.charAt(0) }}
                          </span>
                        }
                        @if (product.links.length > 3) {
                          <span class="more-links">+{{ product.links.length - 3 }}</span>
                        }
                      </div>
                    } @else {
                      <span class="empty-value">Nenhum</span>
                    }
                  </td>
                  <td class="price-cell">
                    @if (getBestPrice(product)) {
                      <span class="best-price">{{ getBestPrice(product) | currency:'BRL' }}</span>
                    } @else {
                      <span class="empty-value">-</span>
                    }
                  </td>
                  <td class="status-cell">
                    <span class="status-badge" [class.active]="product.active" [class.inactive]="!product.active">
                      {{ product.active ? 'Ativo' : 'Inativo' }}
                    </span>
                  </td>
                  <td class="actions-cell">
                    <a [routerLink]="['/admin/blogs', slug(), 'products', product.id]" class="btn-icon" title="Detalhes"><span class="material-symbols-outlined">settings</span></a>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="empty-cell">
                    <div class="empty-state">
                      <span class="empty-icon material-symbols-outlined">shopping_bag</span>
                      <h4>Nenhum produto cadastrado</h4>
                      <p>Crie seu primeiro produto de afiliado.</p>
                      <button class="btn-add-empty" (click)="add.emit()">+ Criar produto</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (pagination() && pagination()!.totalPages > 1) {
          <div class="pagination">
            <button (click)="pageChange.emit(currentPage() - 1)" [disabled]="pagination()!.first">← Anterior</button>
            <span>Página {{ currentPage() + 1 }} de {{ pagination()!.totalPages }}</span>
            <button (click)="pageChange.emit(currentPage() + 1)" [disabled]="pagination()!.last">Próxima →</button>
          </div>
        }
      }
    </div>
  `
})
export class BlogProductsComponent {
  products = input.required<ProductResponse[]>();
  slug = input.required<string>();
  loading = input(false);
  pagination = input<Pagination | null>(null);
  currentPage = input(0);

  add = output<void>();
  pageChange = output<number>();

  getImageUrl(product: ProductResponse): string {
    if (product.imageId) {
      return `${environment.apiUrl}/api/v1/files/${product.imageId}/download`;
    }
    return product.imageUrl || '';
  }

  getBestPrice(product: ProductResponse): number | null {
    if (!product.links || product.links.length === 0) return null;
    const bestPriceLink = product.links.find(l => l.isBestPrice && l.price);
    if (bestPriceLink) return bestPriceLink.price;
    const prices = product.links.filter(l => l.price).map(l => l.price!);
    return prices.length > 0 ? Math.min(...prices) : null;
  }
}
