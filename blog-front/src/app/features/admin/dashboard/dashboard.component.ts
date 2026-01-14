import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminApiService, AuthService} from '../../../core';
import { BlogResponse, DashboardStatsResponse } from '../../../core';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="dashboard">
      <header class="page-header">
        <h1>Dashboard</h1>
        <p>Bem-vindo, {{ authService.user()?.fullName }}!</p>
      </header>

      @if (loading()) {
        <div class="loading-container">
          <div class="spinner"></div>
          <p>Carregando estatísticas...</p>
        </div>
      } @else if (stats()) {
        <!-- Stats Cards -->
        <div class="stats-grid">
          @if (authService.isSuperAdmin()) {
            <div class="stat-card highlight">
              <span class="stat-icon material-symbols-outlined">language</span>
              <div class="stat-info">
                <span class="stat-value">{{ stats()!.totalBlogs }}</span>
                <span class="stat-label">Blogs</span>
              </div>
            </div>
          }
          
          <div class="stat-card highlight">
            <span class="stat-icon material-symbols-outlined">article</span>
            <div class="stat-info">
              <span class="stat-value">{{ stats()!.totalPosts }}</span>
              <span class="stat-label">Posts</span>
              <span class="stat-detail">{{ stats()!.publishedPosts }} publicados</span>
            </div>
          </div>

          <div class="stat-card highlight">
            <span class="stat-icon material-symbols-outlined">shopping_bag</span>
            <div class="stat-info">
              <span class="stat-value">{{ stats()!.totalProducts }}</span>
              <span class="stat-label">Produtos</span>
              <span class="stat-detail">{{ stats()!.activeProducts }} ativos</span>
            </div>
          </div>

          <div class="stat-card highlight">
            <span class="stat-icon material-symbols-outlined">visibility</span>
            <div class="stat-info">
              <span class="stat-value">{{ formatNumber(stats()!.totalPageViews) }}</span>
              <span class="stat-label">Visualizações</span>
              <span class="stat-detail">{{ formatNumber(stats()!.totalUniqueVisitors) }} únicos</span>
            </div>
          </div>

          <div class="stat-card highlight">
            <span class="stat-icon material-symbols-outlined">ads_click</span>
            <div class="stat-info">
              <span class="stat-value">{{ formatNumber(stats()!.totalLinkClicks) }}</span>
              <span class="stat-label">Cliques</span>
              <span class="stat-detail">Links de afiliados</span>
            </div>
          </div>
        </div>

        <div class="content-grid">
          <!-- Blog Performance -->
          @if (authService.isSuperAdmin() && stats()!.blogStats.length > 0) {
            <section class="section-card blogs-performance">
              <div class="section-header">
                <h2><span class="material-symbols-outlined">analytics</span> Performance por Blog</h2>
              </div>
              <div class="blog-stats-table">
                <table>
                  <thead>
                    <tr>
                      <th>Blog</th>
                      <th>Posts</th>
                      <th>Produtos</th>
                      <th>Views</th>
                      <th>Cliques</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (blog of stats()!.blogStats; track blog.slug) {
                      <tr>
                        <td class="blog-name">{{ blog.name }}</td>
                        <td>{{ blog.posts }}</td>
                        <td>{{ blog.products }}</td>
                        <td>{{ formatNumber(blog.pageViews) }}</td>
                        <td>{{ formatNumber(blog.linkClicks) }}</td>
                        <td>
                          <a [routerLink]="['/admin/blogs', blog.slug]" class="btn-view">
                            Ver →
                          </a>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          }

          <!-- Top Posts -->
          <section class="section-card top-posts">
            <div class="section-header">
              <h2><span class="material-symbols-outlined">trophy</span> Posts Mais Vistos</h2>
            </div>
            @if (stats()!.topPosts.length > 0) {
              <div class="top-list">
                @for (post of stats()!.topPosts.slice(0, 5); track post.postSlug; let i = $index) {
                  <div class="top-item">
                    <span class="rank">#{{ i + 1 }}</span>
                    <div class="item-info">
                      <span class="item-title">{{ post.title }}</span>
                      <span class="item-meta">{{ post.blogSlug }} • {{ formatNumber(post.views) }} views</span>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <p class="empty">Nenhum post ainda</p>
            }
          </section>

          <!-- Top Products -->
          <section class="section-card top-products">
            <div class="section-header">
              <h2><span class="material-symbols-outlined">monetization_on</span> Produtos Mais Clicados</h2>
            </div>
            @if (stats()!.topProducts.length > 0) {
              <div class="top-list">
                @for (product of stats()!.topProducts.slice(0, 5); track product.productId; let i = $index) {
                  <div class="top-item">
                    <span class="rank">#{{ i + 1 }}</span>
                    <div class="item-info">
                      <span class="item-title">{{ product.name }}</span>
                      <span class="item-meta">{{ product.blogSlug }} • {{ formatNumber(product.clicks) }} cliques</span>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <p class="empty">Nenhum produto ainda</p>
            }
          </section>
        </div>

        <!-- Daily Chart -->
        @if (stats()!.dailyStats.length > 0) {
          <section class="section-card daily-chart">
            <div class="section-header">
              <h2><span class="material-symbols-outlined">trending_up</span> Últimos 30 Dias</h2>
            </div>
            <div class="chart-bars">
              @for (day of stats()!.dailyStats.slice(0, 30); track day.date) {
                <div class="chart-bar" [title]="day.date + ': ' + day.pageViews + ' views'">
                  <div class="bar-fill" [style.height.%]="getBarHeight(day.pageViews)"></div>
                  <span class="bar-label">{{ getDayLabel(day.date) }}</span>
                </div>
              }
            </div>
          </section>
        }
      } @else {
        <div class="error-container">
          <p>Não foi possível carregar as estatísticas.</p>
          <button (click)="loadStats()" class="btn-retry">Tentar novamente</button>
        </div>
      }
    </div>
  `,
  styles: `
    .dashboard {
      padding: 2rem;
      max-width: 1400px;
      margin: 0 auto;
    }

    .page-header {
      margin-bottom: 2rem;

      h1 {
        margin: 0 0 0.5rem;
        font-size: 1.75rem;
        color: #1a1a2e;
      }

      p {
        margin: 0;
        color: #666;
      }
    }

    .loading-container, .error-container {
      text-align: center;
      padding: 4rem 2rem;
      background: white;
      border-radius: 12px;
      
      .spinner {
        width: 40px;
        height: 40px;
        border: 3px solid #f0f0f0;
        border-top-color: #667eea;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
        margin: 0 auto 1rem;
      }
      
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
      
      p { color: #666; margin: 0; }
      
      .btn-retry {
        margin-top: 1rem;
        padding: 0.5rem 1.5rem;
        background: #667eea;
        color: white;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        &:hover { background: #5a6fd6; }
      }
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }

    .stat-card {
      background: white;
      border-radius: 12px;
      padding: 1.25rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);

      &.highlight {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        .stat-icon { color: white; }
        .stat-value, .stat-label { color: white; }
        .stat-detail { color: rgba(255,255,255,0.8); }
      }

      .stat-icon {
        font-size: 2rem;
      }

      .stat-info {
        display: flex;
        flex-direction: column;
      }

      .stat-value {
        font-size: 1.5rem;
        font-weight: 700;
        color: #1a1a2e;
      }

      .stat-label {
        color: #666;
        font-size: 0.875rem;
      }
      
      .stat-detail {
        font-size: 0.75rem;
        color: #94a3b8;
      }
    }

    .content-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 1.5rem;
      margin-bottom: 1.5rem;

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }

    .section-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);

      .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;

        h2 {
          margin: 0;
          font-size: 1.1rem;
          color: #1a1a2e;
        }
      }
      
      .empty {
        color: #94a3b8;
        text-align: center;
        padding: 2rem;
        font-style: italic;
      }
    }
    
    .blogs-performance {
      grid-column: span 2;
      
      @media (max-width: 1024px) {
        grid-column: span 1;
      }
    }
    
    .blog-stats-table {
      overflow-x: auto;
      
      table {
        width: 100%;
        border-collapse: collapse;
        
        th, td {
          padding: 0.75rem;
          text-align: left;
          border-bottom: 1px solid #f1f5f9;
        }
        
        th {
          font-size: 0.75rem;
          font-weight: 600;
          text-transform: uppercase;
          color: #64748b;
          background: #f8fafc;
        }
        
        td { font-size: 0.875rem; }
        
        .blog-name { font-weight: 500; color: #1e293b; }
        
        .btn-view {
          color: #667eea;
          text-decoration: none;
          font-size: 0.8rem;
          &:hover { text-decoration: underline; }
        }
        
        tbody tr:hover { background: #f8fafc; }
      }
    }

    .top-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .top-item {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.5rem;
      border-radius: 8px;
      transition: background 0.2s;
      
      &:hover { background: #f8fafc; }

      .rank {
        font-size: 0.75rem;
        font-weight: 600;
        color: #667eea;
        min-width: 1.5rem;
      }

      .item-info {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
      }

      .item-title {
        font-size: 0.875rem;
        font-weight: 500;
        color: #1e293b;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .item-meta {
        font-size: 0.75rem;
        color: #64748b;
      }
    }

    .quick-actions {
      h2 {
        margin: 0 0 1rem;
        font-size: 1.1rem;
      }

      .actions-list {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }

      .action-btn {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.875rem;
        background: #f8f9fa;
        border-radius: 8px;
        color: #333;
        text-decoration: none;
        transition: all 0.2s;

        .icon {
          font-size: 1.1rem;
        }

        &:hover {
          background: #667eea;
          color: white;
        }
      }
    }

    .daily-chart {
      .chart-bars {
        display: flex;
        align-items: flex-end;
        gap: 0.25rem;
        height: 150px;
        padding-top: 1rem;
      }

      .chart-bar {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.25rem;
        min-width: 12px;

        .bar-fill {
          width: 100%;
          background: linear-gradient(180deg, #667eea 0%, #764ba2 100%);
          border-radius: 0.25rem 0.25rem 0 0;
          transition: height 0.3s ease;
          min-height: 4px;
        }

        .bar-label {
          font-size: 0.5rem;
          color: #94a3b8;
        }
      }
    }
  `,
})
export class DashboardComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly adminApi = inject(AdminApiService);

  readonly stats = signal<DashboardStatsResponse | null>(null);
  readonly loading = signal(true);
  
  private maxViews = 0;

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats(): void {
    this.loading.set(true);
    this.adminApi.getDashboardStats(30).subscribe({
      next: (stats) => {
        this.stats.set(stats);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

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
    const currentStats = this.stats();
    if (!currentStats || currentStats.dailyStats.length === 0) return 0;
    
    if (this.maxViews === 0) {
      this.maxViews = Math.max(...currentStats.dailyStats.map(d => d.pageViews), 1);
    }
    return Math.max((views / this.maxViews) * 100, 5);
  }

  getDayLabel(dateStr: string): string {
    const date = new Date(dateStr);
    return date.getDate().toString().padStart(2, '0');
  }
}
