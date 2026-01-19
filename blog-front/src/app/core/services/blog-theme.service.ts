import { Injectable, inject, PLATFORM_ID, signal, computed } from '@angular/core';
import { isPlatformBrowser, isPlatformServer } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Title } from '@angular/platform-browser';
import { DOCUMENT } from '@angular/common';
import { Observable, of, tap, catchError, shareReplay, BehaviorSubject } from 'rxjs';
import { BlogConfigResponse } from '../models';
import { environment } from '../../../environments/environment';

/**
 * Centralized service for blog theme management.
 * 
 * This service is responsible for:
 * - Loading blog configuration based on domain (via X-Blog-Domain header)
 * - Caching the blog config to avoid multiple requests
 * - Applying CSS variables to the document root
 * - Setting the document title and favicon based on blog config
 * - Providing blog config to all components
 * 
 * Usage:
 * - Call `initialize()` once at app startup (in APP_INITIALIZER or root component)
 * - Use `blogConfig()` signal to access config in components
 * - Use `getVariable()` to get specific theme variables
 */
@Injectable({
  providedIn: 'root',
})
export class BlogThemeService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly titleService = inject(Title);
  private readonly document = inject(DOCUMENT);

  /**
   * Get the appropriate API base URL depending on platform (browser vs server)
   * On server (SSR), uses ssrApiUrl to reach backend via Docker network
   * On browser, uses apiUrl for external access
   */
  private get apiBaseUrl(): string {
    return isPlatformServer(this.platformId)
      ? (environment.ssrApiUrl || environment.apiUrl)
      : environment.apiUrl;
  }

  // API URLs (computed from platform-aware base)
  private get domainApiUrl(): string {
    return `${this.apiBaseUrl}/api/v1`;
  }
  
  private get legacyApiUrl(): string {
    return `${this.apiBaseUrl}/api/public/v1`;
  }

  // State
  private readonly _blogConfig = new BehaviorSubject<BlogConfigResponse | null>(null);
  private readonly _loading = signal(false);
  private readonly _initialized = signal(false);
  private readonly _error = signal<string | null>(null);
  private appliedVariables: string[] = [];

  // Public signals
  readonly blogConfig = this._blogConfig.asObservable();
  readonly blogConfig$ = computed(() => this._blogConfig.getValue());
  readonly loading = this._loading.asReadonly();
  readonly initialized = this._initialized.asReadonly();
  readonly error = this._error.asReadonly();

  // Computed values from config
  readonly blogSlug = computed(() => this._blogConfig.getValue()?.blogSlug || environment.defaultBlogSlug);
  readonly blogName = computed(() => this._blogConfig.getValue()?.blogName || 'Blog');
  readonly variables = computed(() => this._blogConfig.getValue()?.variables || {});

  // Cached request to avoid multiple calls
  private configRequest$: Observable<BlogConfigResponse> | null = null;

  /**
   * Initialize the blog theme service.
   * Should be called once at app startup.
   * Returns observable that completes when config is loaded.
   */
  initialize(): Observable<BlogConfigResponse | null> {
    if (this._initialized()) {
      return of(this._blogConfig.getValue());
    }

    this._loading.set(true);
    this._error.set(null);

    // Try domain-based API first (uses X-Blog-Domain header from interceptor)
    return this.loadBlogByDomain().pipe(
      tap((config) => {
        if (config) {
          this._blogConfig.next(config);
          this.applyTheme(config);
          this._initialized.set(true);
        }
        this._loading.set(false);
      }),
      catchError((err) => {
        console.error('Failed to load blog config:', err);
        this._error.set('Erro ao carregar configuração do blog');
        this._loading.set(false);
        return of(null);
      })
    );
  }

  /**
   * Force reload the blog configuration
   */
  reload(): Observable<BlogConfigResponse | null> {
    this._initialized.set(false);
    this.configRequest$ = null;
    return this.initialize();
  }

  /**
   * Load blog by domain (uses X-Blog-Domain header)
   */
  private loadBlogByDomain(): Observable<BlogConfigResponse> {
    if (this.configRequest$) {
      return this.configRequest$;
    }

    this.configRequest$ = this.http
      .get<BlogConfigResponse>(`${this.domainApiUrl}/blog`)
      .pipe(
        catchError(() => {
          // Fallback to legacy slug-based API
          return this.http.get<BlogConfigResponse>(
            `${this.legacyApiUrl}/config/${environment.defaultBlogSlug}`
          );
        }),
        shareReplay(1)
      );

    return this.configRequest$;
  }

  /**
   * Get a theme variable value
   */
  getVariable(key: string): string {
    const variables = this._blogConfig.getValue()?.variables;
    if (variables && variables[key]) {
      return variables[key];
    }
    return '';
  }

  /**
   * Apply CSS variables from blog configuration to the document root.
   */
  applyTheme(config: BlogConfigResponse): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const root = document.documentElement;
    const variables = config.variables || {};

    // Clear previously applied variables
    this.clearTheme();

    // Apply each variable to :root
    Object.entries(variables).forEach(([key, value]) => {
      if (key && value) {
        const cssKey = key.startsWith('--') ? key : `--${key}`;
        root.style.setProperty(cssKey, value);
        this.appliedVariables.push(cssKey);
      }
    });

    // Apply document title
    this.applyDocumentTitle(config);

    // Apply favicon
    this.applyFavicon(config);
  }

  /**
   * Set the document title based on blog config
   */
  applyDocumentTitle(config: BlogConfigResponse): void {
    const blogName = config.blogName || 'Blog';
    this.titleService.setTitle(blogName);
  }

  /**
   * Set the page title with blog name suffix
   */
  setPageTitle(pageTitle: string): void {
    const config = this._blogConfig.getValue();
    const blogName = config?.blogName || 'Blog';
    
    if (pageTitle) {
      this.titleService.setTitle(`${pageTitle} | ${blogName}`);
    } else {
      this.titleService.setTitle(blogName);
    }
  }

  /**
   * Apply favicon from blog config or theme variables
   */
  applyFavicon(config: BlogConfigResponse): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Check for favicon in variables (--favicon-url)
    const faviconUrl = config.variables?.['--favicon-url'] || 
                       config.themeConfig?.['faviconUrl'] as string ||
                       config.themeConfig?.['favicon'] as string;

    if (faviconUrl) {
      this.setFavicon(faviconUrl);
    }
  }

  /**
   * Set the favicon dynamically
   */
  setFavicon(url: string): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    // Remove existing favicons
    const existingIcons = this.document.querySelectorAll('link[rel*="icon"]');
    existingIcons.forEach(icon => icon.remove());

    // Determine the type based on the URL
    let iconType = 'image/x-icon';
    if (url.endsWith('.png')) {
      iconType = 'image/png';
    } else if (url.endsWith('.svg')) {
      iconType = 'image/svg+xml';
    } else if (url.endsWith('.gif')) {
      iconType = 'image/gif';
    }

    // Create and append the new favicon
    const link = this.document.createElement('link');
    link.rel = 'icon';
    link.type = iconType;
    link.href = url;
    this.document.head.appendChild(link);

    // Also add as shortcut icon for older browsers
    const shortcutLink = this.document.createElement('link');
    shortcutLink.rel = 'shortcut icon';
    shortcutLink.type = iconType;
    shortcutLink.href = url;
    this.document.head.appendChild(shortcutLink);
  }

  /**
   * Apply variables from a plain object (useful for previewing themes)
   */
  applyVariables(variables: Record<string, string>): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const root = document.documentElement;

    Object.entries(variables).forEach(([key, value]) => {
      if (key && value) {
        const cssKey = key.startsWith('--') ? key : `--${key}`;
        root.style.setProperty(cssKey, value);
        this.appliedVariables.push(cssKey);
      }
    });
  }

  /**
   * Clear all applied theme variables
   */
  clearTheme(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const root = document.documentElement;

    this.appliedVariables.forEach((key) => {
      root.style.removeProperty(key);
    });

    this.appliedVariables = [];
  }

  /**
   * Get CSS variable value directly from DOM
   */
  getCssVariable(key: string): string | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }

    const cssKey = key.startsWith('--') ? key : `--${key}`;
    return getComputedStyle(document.documentElement).getPropertyValue(cssKey).trim() || null;
  }

  /**
   * Set a single CSS variable
   */
  setCssVariable(key: string, value: string): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const cssKey = key.startsWith('--') ? key : `--${key}`;
    document.documentElement.style.setProperty(cssKey, value);

    if (!this.appliedVariables.includes(cssKey)) {
      this.appliedVariables.push(cssKey);
    }
  }
}
