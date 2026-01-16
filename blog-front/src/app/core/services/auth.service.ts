import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { AuthRequest, LoginResponse, TotpVerifyRequest, TotpSetupRequest, UserResponse } from '../models';
import { StorageService } from './storage.service';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);

  private readonly apiUrl = `${environment.apiUrl}/api/admin/v1/auth`;

  private readonly currentUser = signal<UserResponse | null>(null);
  
  // TOTP state for login flow
  private readonly _totpRequired = signal(false);
  private readonly _totpSetupRequired = signal(false);
  private readonly _tempToken = signal<string | null>(null);
  private readonly _setupToken = signal<string | null>(null);
  private readonly _qrCodeDataUrl = signal<string | null>(null);
  private readonly _manualEntryKey = signal<string | null>(null);
  private readonly _totpEmail = signal<string | null>(null);
  
  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => !!this.currentUser());
  readonly isAdmin = computed(() => {
    const user = this.currentUser();
    return user?.role === 'SUPER_ADMIN' || user?.role === 'BLOG_ADMIN';
  });
  readonly isSuperAdmin = computed(() => this.currentUser()?.role === 'SUPER_ADMIN');

  // TOTP state (readonly)
  readonly totpRequired = this._totpRequired.asReadonly();
  readonly totpSetupRequired = this._totpSetupRequired.asReadonly();
  readonly tempToken = this._tempToken.asReadonly();
  readonly setupToken = this._setupToken.asReadonly();
  readonly qrCodeDataUrl = this._qrCodeDataUrl.asReadonly();
  readonly manualEntryKey = this._manualEntryKey.asReadonly();
  readonly totpEmail = this._totpEmail.asReadonly();

  constructor() {
    this.loadUserFromStorage();
  }

  private loadUserFromStorage(): void {
    const user = this.storage.getUser<UserResponse>();
    if (user && this.storage.getToken()) {
      this.currentUser.set(user);
    }
  }

  /**
   * Login with email and password.
   * Returns LoginResponse indicating next step (SUCCESS, TOTP_REQUIRED, or TOTP_SETUP_REQUIRED)
   */
  login(credentials: AuthRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap((response) => {
        this.handleLoginResponse(response);
      }),
      catchError((error) => {
        this.clearTotpState();
        return throwError(() => error);
      })
    );
  }

  /**
   * Verify TOTP code during login
   */
  verifyTotp(code: string): Observable<LoginResponse> {
    const request: TotpVerifyRequest = {
      code,
      tempToken: this._tempToken()!,
    };

    return this.http.post<LoginResponse>(`${this.apiUrl}/totp/verify`, request).pipe(
      tap((response) => {
        this.handleLoginResponse(response);
      }),
      catchError((error) => {
        return throwError(() => error);
      })
    );
  }

  /**
   * Complete TOTP setup with verification code
   */
  completeTotpSetup(code: string): Observable<LoginResponse> {
    const request: TotpSetupRequest = {
      code,
      setupToken: this._setupToken()!,
    };

    return this.http.post<LoginResponse>(`${this.apiUrl}/totp/setup`, request).pipe(
      tap((response) => {
        this.handleLoginResponse(response);
      }),
      catchError((error) => {
        return throwError(() => error);
      })
    );
  }

  private handleLoginResponse(response: LoginResponse): void {
    switch (response.status) {
      case 'SUCCESS':
        this.clearTotpState();
        if (response.accessToken && response.user) {
          this.storage.setToken(response.accessToken);
          this.storage.setUser(response.user);
          this.currentUser.set(response.user);
        }
        break;

      case 'TOTP_REQUIRED':
        this._totpRequired.set(true);
        this._totpSetupRequired.set(false);
        this._tempToken.set(response.tempToken || null);
        this._totpEmail.set(response.email || null);
        break;

      case 'TOTP_SETUP_REQUIRED':
        this._totpRequired.set(false);
        this._totpSetupRequired.set(true);
        this._setupToken.set(response.setupToken || null);
        this._qrCodeDataUrl.set(response.qrCodeDataUrl || null);
        this._manualEntryKey.set(response.manualEntryKey || null);
        this._totpEmail.set(response.email || null);
        break;
    }
  }

  clearTotpState(): void {
    this._totpRequired.set(false);
    this._totpSetupRequired.set(false);
    this._tempToken.set(null);
    this._setupToken.set(null);
    this._qrCodeDataUrl.set(null);
    this._manualEntryKey.set(null);
    this._totpEmail.set(null);
  }

  logout(): void {
    this.storage.clear();
    this.currentUser.set(null);
    this.clearTotpState();
    this.router.navigate(['/admin/login']);
  }

  getToken(): string | null {
    return this.storage.getToken();
  }

  hasAccessToBlog(blogSlug: string): boolean {
    const user = this.currentUser();
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN') return true;
    return user.assignedBlogSlugs?.includes(blogSlug) ?? false;
  }
}
