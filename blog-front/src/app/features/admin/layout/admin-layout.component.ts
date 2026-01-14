import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterOutlet, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="admin-layout">
      <aside class="sidebar">
        <div class="sidebar-header">
          <h1><span class="material-symbols-outlined">edit_note</span> Blog Admin</h1>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/admin" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">
            <span class="material-symbols-outlined">dashboard</span>
            Dashboard
          </a>
          @if (authService.isSuperAdmin()) {
            <a routerLink="/admin/blogs" routerLinkActive="active">
              <span class="material-symbols-outlined">language</span>
              Blogs
            </a>
            <a routerLink="/admin/variables" routerLinkActive="active">
              <span class="material-symbols-outlined">palette</span>
              Variáveis
            </a>
            <a routerLink="/admin/theme-editor" routerLinkActive="active">
              <span class="material-symbols-outlined">code</span>
              Theme Editor
            </a>
          }
          <a routerLink="/admin/files" routerLinkActive="active">
            <span class="material-symbols-outlined">folder</span>
            Arquivos
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="user-info">
            <span class="user-name">{{ authService.user()?.fullName }}</span>
            <span class="user-role">{{ getRoleLabel(authService.user()?.role) }}</span>
          </div>
          <button (click)="logout()" class="btn-logout">
            Sair
          </button>
        </div>
      </aside>

      <main class="main-content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .admin-layout {
      display: flex;
      min-height: 100vh;
    }

    .sidebar {
      width: 260px;
      background: #1a1a2e;
      color: white;
      display: flex;
      flex-direction: column;
      position: fixed;
      height: 100vh;
      left: 0;
      top: 0;
    }

    .sidebar-header {
      padding: 1.5rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);

      h1 {
        margin: 0;
        font-size: 1.25rem;
      }
    }

    .sidebar-nav {
      flex: 1;
      padding: 1rem 0;
      overflow-y: auto;

      a {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        padding: 0.875rem 1.5rem;
        color: rgba(255, 255, 255, 0.7);
        text-decoration: none;
        transition: all 0.2s;

        .icon {
          font-size: 1.1rem;
        }

        &:hover {
          background: rgba(255, 255, 255, 0.05);
          color: white;
        }

        &.active {
          background: rgba(102, 126, 234, 0.2);
          color: #667eea;
          border-left: 3px solid #667eea;
        }
      }
    }

    .sidebar-footer {
      padding: 1rem 1.5rem;
      border-top: 1px solid rgba(255, 255, 255, 0.1);

      .user-info {
        margin-bottom: 0.75rem;

        .user-name {
          display: block;
          font-weight: 500;
          margin-bottom: 0.25rem;
        }

        .user-role {
          font-size: 0.8rem;
          color: rgba(255, 255, 255, 0.5);
          text-transform: uppercase;
        }
      }

      .btn-logout {
        width: 100%;
        padding: 0.625rem;
        background: rgba(255, 255, 255, 0.1);
        color: white;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        transition: background 0.2s;

        &:hover {
          background: rgba(220, 53, 69, 0.5);
        }
      }
    }

    .main-content {
      flex: 1;
      margin-left: 260px;
      background: #f5f7fa;
      min-height: 100vh;
    }
  `,
})
export class AdminLayoutComponent {
  readonly authService = inject(AuthService);

  getRoleLabel(role?: string): string {
    const labels: Record<string, string> = {
      SUPER_ADMIN: 'Super Admin',
      BLOG_ADMIN: 'Admin',
      AUTHOR: 'Autor',
    };
    return role ? labels[role] || role : '';
  }

  logout(): void {
    this.authService.logout();
  }
}
