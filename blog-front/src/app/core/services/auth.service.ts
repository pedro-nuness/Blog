import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { AuthRequest, AuthResponse, UserResponse } from '../models';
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
  
  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => !!this.currentUser());
  readonly isAdmin = computed(() => {
    const user = this.currentUser();
    return user?.role === 'SUPER_ADMIN' || user?.role === 'BLOG_ADMIN';
  });
  readonly isSuperAdmin = computed(() => this.currentUser()?.role === 'SUPER_ADMIN');

  constructor() {
    this.loadUserFromStorage();
  }

  private loadUserFromStorage(): void {
    const user = this.storage.getUser<UserResponse>();
    if (user && this.storage.getToken()) {
      this.currentUser.set(user);
    }
  }

  login(credentials: AuthRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap((response) => {
        this.storage.setToken(response.accessToken);
        this.storage.setUser(response.user);
        this.currentUser.set(response.user);
      }),
      catchError((error) => {
        return throwError(() => error);
      })
    );
  }

  logout(): void {
    this.storage.clear();
    this.currentUser.set(null);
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
