import { Injectable, inject, PLATFORM_ID, signal, computed } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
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

  // API URLs
  private readonly domainApiUrl = `${environment.apiUrl}/api/v1`;
  private readonly legacyApiUrl = `${environment.apiUrl}/api/public/v1`;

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
