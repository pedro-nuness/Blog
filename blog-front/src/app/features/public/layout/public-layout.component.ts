import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PublicApiService, ThemeService } from '../../../core/services';
import { BlogConfigResponse } from '../../../core/models';
import { environment } from '../../../../environments/environment';

interface NavLink {
  label: string;
  url: string;
}

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, FormsModule],
  template: `
    <div class="public-layout" [class.sticky-header]="isHeaderSticky()">
      <!-- Header / Navigation -->
      <header class="site-header">
        <div class="header-container">
          <!-- Logo -->
          <a routerLink="/" class="logo">
            @if (logoUrl()) {
              <img [src]="logoUrl()" [alt]="blogName()" [style.height]="logoHeight()" />
            } @else {
              <span class="logo-text">{{ blogName() }}</span>
            }
          </a>

          <!-- Desktop Navigation -->
          <nav class="main-nav desktop-only">
            @for (link of navLinks(); track link.label) {
              <a 
                [routerLink]="link.url" 
                routerLinkActive="active" 
                [routerLinkActiveOptions]="{ exact: link.url === '/' }"
                class="nav-link">
                {{ link.label }}
              </a>
            }
          </nav>

          <!-- Search Button -->
          <button class="search-btn" (click)="toggleSearch()" aria-label="Buscar">
            <span class="material-symbols-outlined">search</span>
          </button>

          <!-- Mobile Menu Toggle -->
          <button class="mobile-menu-btn desktop-hide" (click)="toggleMobileMenu()" aria-label="Menu">
            <span class="material-symbols-outlined">{{ mobileMenuOpen() ? 'close' : 'menu' }}</span>
          </button>
        </div>

        <!-- Search Bar -->
        @if (searchOpen()) {
          <div class="search-bar">
            <div class="search-container">
              <span class="material-symbols-outlined">search</span>
              <input 
                type="text" 
                placeholder="Buscar posts..." 
                [(ngModel)]="searchQuery"
                (keyup.enter)="search()"
                autofocus
              />
              <button class="close-search" (click)="toggleSearch()">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
          </div>
        }

        <!-- Mobile Navigation -->
        @if (mobileMenuOpen()) {
          <nav class="mobile-nav">
            @for (link of navLinks(); track link.label) {
              <a 
                [routerLink]="link.url" 
                routerLinkActive="active"
                [routerLinkActiveOptions]="{ exact: link.url === '/' }"
                class="mobile-nav-link"
                (click)="closeMobileMenu()">
                {{ link.label }}
              </a>
            }
            
            <!-- Social Links in Mobile -->
            <div class="mobile-social">
              @if (socialFacebook()) {
                <a [href]="socialFacebook()" target="_blank" rel="noopener" aria-label="Facebook">
                  <span class="material-symbols-outlined">facebook</span>
                </a>
              }
              @if (socialInstagram()) {
                <a [href]="socialInstagram()" target="_blank" rel="noopener" aria-label="Instagram">
                  <span class="material-symbols-outlined">photo_camera</span>
                </a>
              }
              @if (socialTwitter()) {
                <a [href]="socialTwitter()" target="_blank" rel="noopener" aria-label="Twitter">
                  <span class="material-symbols-outlined">tag</span>
                </a>
              }
              @if (socialYoutube()) {
                <a [href]="socialYoutube()" target="_blank" rel="noopener" aria-label="YouTube">
                  <span class="material-symbols-outlined">play_circle</span>
                </a>
              }
            </div>
          </nav>
        }
      </header>

      <!-- Main Content -->
      <main class="main-content">
        <router-outlet />
      </main>

      <!-- Footer -->
      <footer class="site-footer">
        <div class="footer-container">
          <div class="footer-grid">
            <!-- About Section -->
            <div class="footer-section about">
              <h3>{{ blogName() }}</h3>
              <p>{{ footerAbout() }}</p>
            </div>

            <!-- Quick Links -->
            <div class="footer-section links">
              <h4>Links</h4>
              <ul>
                @for (link of footerLinks(); track link.label) {
                  <li><a [routerLink]="link.url">{{ link.label }}</a></li>
                }
              </ul>
            </div>

            <!-- Social Links -->
            <div class="footer-section social">
              <h4>Redes Sociais</h4>
              <div class="social-links">
                @if (socialFacebook()) {
                  <a [href]="socialFacebook()" target="_blank" rel="noopener" aria-label="Facebook" class="social-link">
                    <span class="material-symbols-outlined">facebook</span>
                  </a>
                }
                @if (socialInstagram()) {
                  <a [href]="socialInstagram()" target="_blank" rel="noopener" aria-label="Instagram" class="social-link">
                    <span class="material-symbols-outlined">photo_camera</span>
                  </a>
                }
                @if (socialTwitter()) {
                  <a [href]="socialTwitter()" target="_blank" rel="noopener" aria-label="Twitter" class="social-link">
                    <span class="material-symbols-outlined">tag</span>
                  </a>
                }
                @if (socialYoutube()) {
                  <a [href]="socialYoutube()" target="_blank" rel="noopener" aria-label="YouTube" class="social-link">
                    <span class="material-symbols-outlined">play_circle</span>
                  </a>
                }
                @if (socialTiktok()) {
                  <a [href]="socialTiktok()" target="_blank" rel="noopener" aria-label="TikTok" class="social-link">
                    <span class="material-symbols-outlined">music_note</span>
                  </a>
                }
                @if (socialPinterest()) {
                  <a [href]="socialPinterest()" target="_blank" rel="noopener" aria-label="Pinterest" class="social-link">
                    <span class="material-symbols-outlined">push_pin</span>
                  </a>
                }
              </div>
            </div>

            <!-- Newsletter -->
            @if (newsletterEnabled()) {
              <div class="footer-section newsletter">
                <h4>{{ newsletterTitle() }}</h4>
                <p>{{ newsletterSubtitle() }}</p>
                <form class="newsletter-form" (submit)="subscribeNewsletter($event)">
                  <input 
                    type="email" 
                    [placeholder]="newsletterPlaceholder()" 
                    [(ngModel)]="newsletterEmail"
                    name="email"
                    required
                  />
                  <button type="submit">{{ newsletterButtonText() }}</button>
                </form>
              </div>
            }
          </div>

          <!-- Copyright -->
          <div class="footer-bottom">
            <p>{{ footerCopyright() }}</p>
          </div>
        </div>
      </footer>
    </div>
  `,
  styles: `
    .public-layout {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    /* Header Styles */
    .site-header {
      background: var(--header-bg, #ffffff);
      color: var(--header-text, #1a1a2e);
      box-shadow: var(--shadow-sm, 0 2px 8px rgba(0, 0, 0, 0.08));
      position: relative;
      z-index: 1000;
    }

    .sticky-header .site-header {
      position: sticky;
      top: 0;
    }

    .header-container {
      max-width: var(--container-max-width, 1200px);
      margin: 0 auto;
      padding: 0 var(--spacing-lg, 1.5rem);
      height: var(--header-height, 70px);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--spacing-lg, 1.5rem);
    }

    .logo {
      text-decoration: none;
      color: inherit;
      display: flex;
      align-items: center;
      
      img {
        max-height: 40px;
        width: auto;
      }

      .logo-text {
        font-size: 1.5rem;
        font-weight: 700;
        background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
      }
    }

    .main-nav {
      display: flex;
      align-items: center;
      gap: var(--spacing-md, 1rem);
      flex: 1;
      justify-content: center;
    }

    .nav-link {
      color: var(--header-text, #1a1a2e);
      text-decoration: none;
      font-weight: 500;
      padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
      border-radius: var(--border-radius-md, 8px);
      transition: all var(--transition-normal, 0.2s);

      &:hover {
        background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
        color: var(--primary-color, #667eea);
      }

      &.active {
        background: var(--primary-color, #667eea);
        color: var(--primary-contrast, white);
      }
    }

    .search-btn, .mobile-menu-btn {
      background: none;
      border: none;
      padding: var(--spacing-sm, 0.5rem);
      cursor: pointer;
      color: var(--header-text, #1a1a2e);
      border-radius: var(--border-radius-md, 8px);
      transition: all var(--transition-normal, 0.2s);

      &:hover {
        background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
        color: var(--primary-color, #667eea);
      }

      span {
        font-size: 1.5rem;
      }
    }

    .desktop-hide {
      display: none;
    }

    /* Search Bar */
    .search-bar {
      background: var(--surface-color, white);
      border-top: 1px solid var(--border-color, #e0e0e0);
      padding: var(--spacing-md, 1rem);
      animation: slideDown 0.2s ease-out;
    }

    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateY(-10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .search-container {
      max-width: var(--container-max-width, 1200px);
      margin: 0 auto;
      display: flex;
      align-items: center;
      gap: var(--spacing-sm, 0.5rem);
      background: var(--background-color, #f5f5f5);
      padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
      border-radius: var(--border-radius-lg, 12px);

      input {
        flex: 1;
        border: none;
        background: none;
        padding: var(--spacing-sm, 0.5rem);
        font-size: 1rem;
        color: var(--text-color, #1a1a2e);

        &:focus {
          outline: none;
        }
      }

      .close-search {
        background: none;
        border: none;
        cursor: pointer;
        color: var(--text-muted, #888);
        padding: var(--spacing-xs, 0.25rem);

        &:hover {
          color: var(--text-color, #1a1a2e);
        }
      }
    }

    /* Mobile Navigation */
    .mobile-nav {
      display: none;
      flex-direction: column;
      padding: var(--spacing-md, 1rem);
      background: var(--surface-color, white);
      border-top: 1px solid var(--border-color, #e0e0e0);
      animation: slideDown 0.2s ease-out;
    }

    .mobile-nav-link {
      color: var(--text-color, #1a1a2e);
      text-decoration: none;
      padding: var(--spacing-md, 1rem);
      border-radius: var(--border-radius-md, 8px);
      font-weight: 500;
      transition: all var(--transition-normal, 0.2s);

      &:hover, &.active {
        background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
        color: var(--primary-color, #667eea);
      }
    }

    .mobile-social {
      display: flex;
      gap: var(--spacing-md, 1rem);
      padding: var(--spacing-md, 1rem);
      justify-content: center;
      border-top: 1px solid var(--border-color, #e0e0e0);
      margin-top: var(--spacing-md, 1rem);

      a {
        color: var(--text-muted, #888);
        transition: color var(--transition-normal, 0.2s);

        &:hover {
          color: var(--primary-color, #667eea);
        }
      }
    }

    /* Main Content */
    .main-content {
      flex: 1;
    }

    /* Footer Styles */
    .site-footer {
      background: var(--footer-bg, #1a1a2e);
      color: var(--footer-text, #ffffff);
      margin-top: auto;
    }

    .footer-container {
      max-width: var(--container-max-width, 1200px);
      margin: 0 auto;
      padding: var(--spacing-xl, 2rem) var(--spacing-lg, 1.5rem);
    }

    .footer-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: var(--spacing-xl, 2rem);
      margin-bottom: var(--spacing-xl, 2rem);
    }

    .footer-section {
      h3 {
        font-size: 1.5rem;
        margin: 0 0 var(--spacing-md, 1rem);
        background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
      }

      h4 {
        font-size: 1.1rem;
        margin: 0 0 var(--spacing-md, 1rem);
        color: var(--footer-text, #ffffff);
      }

      p {
        color: var(--footer-text-secondary, rgba(255, 255, 255, 0.7));
        line-height: var(--line-height-base, 1.6);
        margin: 0;
      }

      &.links ul {
        list-style: none;
        padding: 0;
        margin: 0;

        li {
          margin-bottom: var(--spacing-sm, 0.5rem);
        }

        a {
          color: var(--footer-text-secondary, rgba(255, 255, 255, 0.7));
          text-decoration: none;
          transition: color var(--transition-normal, 0.2s);

          &:hover {
            color: var(--primary-color, #667eea);
          }
        }
      }
    }

    .social-links {
      display: flex;
      gap: var(--spacing-md, 1rem);
      flex-wrap: wrap;
    }

    .social-link {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      background: var(--footer-social-bg, rgba(255, 255, 255, 0.1));
      border-radius: var(--border-radius-md, 8px);
      color: var(--footer-text, #ffffff);
      transition: all var(--transition-normal, 0.2s);

      &:hover {
        background: var(--primary-color, #667eea);
        transform: translateY(-2px);
      }
    }

    /* Newsletter Form */
    .newsletter-form {
      display: flex;
      gap: var(--spacing-sm, 0.5rem);
      margin-top: var(--spacing-md, 1rem);

      input {
        flex: 1;
        padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
        border: 1px solid var(--footer-input-border, rgba(255, 255, 255, 0.2));
        background: var(--footer-input-bg, rgba(255, 255, 255, 0.1));
        border-radius: var(--border-radius-md, 8px);
        color: var(--footer-text, white);
        font-size: 0.95rem;

        &::placeholder {
          color: var(--footer-text-muted, rgba(255, 255, 255, 0.5));
        }

        &:focus {
          outline: none;
          border-color: var(--primary-color, #667eea);
        }
      }

      button {
        padding: var(--spacing-sm, 0.5rem) var(--spacing-md, 1rem);
        background: var(--primary-color, #667eea);
        color: var(--primary-contrast, white);
        border: none;
        border-radius: var(--border-radius-md, 8px);
        cursor: pointer;
        font-weight: 500;
        white-space: nowrap;
        transition: all var(--transition-normal, 0.2s);

        &:hover {
          background: var(--secondary-color, #764ba2);
          transform: translateY(-1px);
        }
      }
    }

    .footer-bottom {
      text-align: center;
      padding-top: var(--spacing-lg, 1.5rem);
      border-top: 1px solid var(--footer-border, rgba(255, 255, 255, 0.1));

      p {
        color: var(--footer-text-muted, rgba(255, 255, 255, 0.5));
        font-size: 0.9rem;
        margin: 0;
      }
    }

    /* Responsive */
    @media (max-width: 768px) {
      .desktop-only {
        display: none;
      }

      .desktop-hide {
        display: block;
      }

      .mobile-nav {
        display: flex;
      }

      .header-container {
        padding: 0 var(--spacing-md, 1rem);
      }

      .footer-grid {
        grid-template-columns: 1fr;
        text-align: center;
      }

      .social-links {
        justify-content: center;
      }

      .newsletter-form {
        flex-direction: column;
      }
    }
  `,
})
export class PublicLayoutComponent implements OnInit {
  private readonly publicApi = inject(PublicApiService);
  private readonly theme = inject(ThemeService);

  readonly blogSlug = environment.defaultBlogSlug;
  readonly blogConfig = signal<BlogConfigResponse | null>(null);

  // UI State
  readonly mobileMenuOpen = signal(false);
  readonly searchOpen = signal(false);
  searchQuery = '';
  newsletterEmail = '';

  // Computed values from blog config variables
  readonly blogName = computed(() => this.blogConfig()?.blogName || 'Blog');
  readonly logoUrl = computed(() => this.getVariable('--logo-url'));
  readonly logoHeight = computed(() => this.getVariable('--logo-height') || '40px');
  readonly isHeaderSticky = computed(() => this.getVariable('--header-sticky') === 'true');
  
  // Navigation
  readonly navLinks = computed(() => {
    const json = this.getVariable('--nav-links');
    if (json) {
      try {
        return JSON.parse(json) as NavLink[];
      } catch {
        return [];
      }
    }
    return [
      { label: 'Início', url: '/' },
      { label: 'Sobre', url: '/sobre' },
      { label: 'Contato', url: '/contato' }
    ];
  });

  readonly footerLinks = computed(() => {
    const json = this.getVariable('--footer-links');
    if (json) {
      try {
        return JSON.parse(json) as NavLink[];
      } catch {
        return [];
      }
    }
    return [];
  });

  // Social Links
  readonly socialFacebook = computed(() => this.getVariable('--social-facebook'));
  readonly socialInstagram = computed(() => this.getVariable('--social-instagram'));
  readonly socialTwitter = computed(() => this.getVariable('--social-twitter'));
  readonly socialYoutube = computed(() => this.getVariable('--social-youtube'));
  readonly socialTiktok = computed(() => this.getVariable('--social-tiktok'));
  readonly socialPinterest = computed(() => this.getVariable('--social-pinterest'));

  // Footer
  readonly footerAbout = computed(() => 
    this.getVariable('--footer-about') || 'Somos apaixonados por compartilhar conhecimento.'
  );
  readonly footerCopyright = computed(() => 
    this.getVariable('--footer-copyright') || `© ${new Date().getFullYear()} Blog. Todos os direitos reservados.`
  );

  // Newsletter
  readonly newsletterEnabled = computed(() => this.getVariable('--newsletter-enabled') === 'true');
  readonly newsletterTitle = computed(() => this.getVariable('--newsletter-title') || 'Fique por dentro');
  readonly newsletterSubtitle = computed(() => 
    this.getVariable('--newsletter-subtitle') || 'Receba as melhores ofertas direto no seu email'
  );
  readonly newsletterPlaceholder = computed(() => 
    this.getVariable('--newsletter-placeholder') || 'Digite seu melhor email'
  );
  readonly newsletterButtonText = computed(() => 
    this.getVariable('--newsletter-button-text') || 'Inscrever-se'
  );

  ngOnInit(): void {
    this.loadBlogConfig();
  }

  loadBlogConfig(): void {
    this.publicApi.getBlogConfig(this.blogSlug).subscribe({
      next: (config) => {
        this.blogConfig.set(config);
        this.theme.applyBlogTheme(config);
      },
      error: (err) => console.error('Error loading blog config:', err),
    });
  }

  private getVariable(key: string): string {
    const variables = this.blogConfig()?.variables;
    if (variables && variables[key]) {
      return variables[key];
    }
    return '';
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(v => !v);
    if (this.mobileMenuOpen()) {
      this.searchOpen.set(false);
    }
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  toggleSearch(): void {
    this.searchOpen.update(v => !v);
    if (this.searchOpen()) {
      this.mobileMenuOpen.set(false);
    }
  }

  search(): void {
    if (this.searchQuery.trim()) {
      // TODO: Implement search navigation
      console.log('Search:', this.searchQuery);
    }
  }

  subscribeNewsletter(event: Event): void {
    event.preventDefault();
    if (this.newsletterEmail.trim()) {
      // TODO: Implement newsletter subscription
      console.log('Newsletter subscription:', this.newsletterEmail);
      this.newsletterEmail = '';
      alert('Inscrição realizada com sucesso!');
    }
  }
}
