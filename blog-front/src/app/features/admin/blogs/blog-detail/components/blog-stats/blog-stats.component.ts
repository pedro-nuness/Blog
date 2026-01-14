import { Component, input, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BlogStatsResponse } from '../../../../../../core/models';

@Component({
  selector: 'app-blog-stats',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="stats-overview">
      @if (loading()) {
        <div class="stats-loading">
          <p>Carregando estatísticas...</p>
        </div>
      } @else if (stats()) {
        <!-- Summary Cards -->
        <div class="stats-cards">
          <div class="stat-card">
            <div class="stat-icon"><span class="material-symbols-outlined">article</span></div>
            <div class="stat-content">
              <span class="stat-value">{{ stats()!.totalPosts }}</span>
              <span class="stat-label">Posts Totais</span>
              <span class="stat-detail">{{ stats()!.publishedPosts }} publicados • {{ stats()!.draftPosts }} rascunhos</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon"><span class="material-symbols-outlined">shopping_bag</span></div>
            <div class="stat-content">
              <span class="stat-value">{{ stats()!.totalProducts }}</span>
              <span class="stat-label">Produtos</span>
              <span class="stat-detail">{{ stats()!.activeProducts }} ativos</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon"><span class="material-symbols-outlined">visibility</span></div>
            <div class="stat-content">
              <span class="stat-value">{{ formatNumber(stats()!.totalPageViews) }}</span>
              <span class="stat-label">Visualizações</span>
              <span class="stat-detail">{{ formatNumber(stats()!.totalUniqueVisitors) }} visitantes únicos</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon"><span class="material-symbols-outlined">link</span></div>
            <div class="stat-content">
              <span class="stat-value">{{ formatNumber(stats()!.totalLinkClicks) }}</span>
              <span class="stat-label">Cliques em Links</span>
              <span class="stat-detail">Links de afiliados</span>
            </div>
          </div>
        </div>

        <!-- Top Content -->
        <div class="stats-details">
          <!-- Top Posts -->
          <div class="stats-section">
            <h3><span class="material-symbols-outlined">analytics</span> Posts mais vistos</h3>
            @if (stats()!.topPosts.length > 0) {
              <div class="top-list">
                @for (post of stats()!.topPosts; track post.slug; let i = $index) {
                  <div class="top-item">
                    <span class="rank">#{{ i + 1 }}</span>
                    <div class="item-info">
                      <span class="item-title">{{ post.title }}</span>
                      <span class="item-meta">{{ formatNumber(post.views) }} views</span>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <p class="no-data">Nenhum post ainda</p>
            }
          </div>

          <!-- Top Products -->
          <div class="stats-section">
            <h3><span class="material-symbols-outlined">trophy</span> Produtos mais clicados</h3>
            @if (stats()!.topProducts.length > 0) {
              <div class="top-list">
                @for (product of stats()!.topProducts; track product.productId; let i = $index) {
                  <div class="top-item">
                    <span class="rank">#{{ i + 1 }}</span>
                    <div class="item-info">
                      <span class="item-title">{{ product.name }}</span>
                      <span class="item-meta">{{ formatNumber(product.clicks) }} cliques</span>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <p class="no-data">Nenhum produto ainda</p>
            }
          </div>
        </div>

        <!-- Daily Chart placeholder -->
        @if (stats()!.dailyStats.length > 0) {
          <div class="stats-chart">
            <h3><span class="material-symbols-outlined">trending_up</span> Últimos {{ stats()!.dailyStats.length }} dias</h3>
            <div class="chart-bars">
              @for (day of stats()!.dailyStats.slice(0, 14); track day.date) {
                <div class="chart-bar" [title]="day.date + ': ' + day.pageViews + ' views'">
                  <div class="bar-fill" [style.height.%]="getBarHeight(day.pageViews)"></div>
                  <span class="bar-label">{{ getDayLabel(day.date) }}</span>
                </div>
              }
            </div>
          </div>
        }
      } @else {
        <div class="stats-empty">
          <p>Não foi possível carregar as estatísticas</p>
        </div>
      }
    </div>
  `
})
export class BlogStatsComponent {
  stats = input<BlogStatsResponse | null>(null);
  loading = input<boolean>(false);

  private maxViews = 0;

  formatNumber(value: number): string {
    if (value >= 1000000) {
      return (value / 1000000).toFixed(1) + 'M';
    }
    if (value >= 1000) {
      return (value / 1000).toFixed(1) + 'K';
    }
    return value.toString();
  }

  getBarHeight(views: number): number {
    const stats = this.stats();
    if (!stats || stats.dailyStats.length === 0) return 0;
    
    if (this.maxViews === 0) {
      this.maxViews = Math.max(...stats.dailyStats.map(d => d.pageViews), 1);
    }
    return Math.max((views / this.maxViews) * 100, 5);
  }

  getDayLabel(dateStr: string): string {
    const date = new Date(dateStr);
    return date.getDate().toString().padStart(2, '0');
  }
}
