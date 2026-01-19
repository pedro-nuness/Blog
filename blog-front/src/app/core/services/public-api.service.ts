import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { isPlatformServer } from '@angular/common';
import { Observable } from 'rxjs';
import {
  BlogConfigResponse,
  PostSummaryResponse,
  PostResponse,
  PageResponse,
  PostProductResponse,
  AnalyticsEventRequest,
  CategoryResponse,
  ContactMessageRequest,
} from '../models';
import { environment } from '../../../environments/environment';
import { DomainService } from './domain.service';

@Injectable({
  providedIn: 'root',
})
export class PublicApiService {
  private readonly http = inject(HttpClient);
  private readonly domainService = inject(DomainService);
  private readonly platformId = inject(PLATFORM_ID);
  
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
  
  private get baseUrl(): string {
    return `${this.apiBaseUrl}/api/public/v1`;
  }
  
  private get publicV1Url(): string {
    return `${this.apiBaseUrl}/api/v1`;
  }
  
  // New domain-based API URL (resolves blog from X-Blog-Domain header)
  private get domainApiUrl(): string {
    return `${this.apiBaseUrl}/api/v1`;
  }

  /**
   * Get current blog slug from domain service
   */
  getCurrentBlogSlug(): string {
    return this.domainService.getBlogSlug();
  }

  // ==========================================
  // Domain-based endpoints (no slug required)
  // Uses X-Blog-Domain header set by interceptor
  // ==========================================

  /**
   * Get blog info based on current domain
   */
  getBlog(): Observable<BlogConfigResponse> {
    return this.http.get<BlogConfigResponse>(`${this.domainApiUrl}/blog`);
  }

  /**
   * Get posts for current domain's blog
   */
  getPostsByDomain(page = 0, size = 10): Observable<PageResponse<PostSummaryResponse>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PageResponse<PostSummaryResponse>>(
      `${this.domainApiUrl}/posts`,
      { params }
    );
  }

  /**
   * Get a single post by slug for current domain
   */
  getPostByDomain(postSlug: string): Observable<PostResponse> {
    return this.http.get<PostResponse>(`${this.domainApiUrl}/posts/${postSlug}`);
  }

  /**
   * Search posts for current domain's blog
   */
  searchPostsByDomain(options?: { q?: string; categoryId?: string; page?: number; size?: number }): Observable<PageResponse<PostSummaryResponse>> {
    let params = new HttpParams()
      .set('page', (options?.page ?? 0).toString())
      .set('size', (options?.size ?? 10).toString());
    
    if (options?.q) {
      params = params.set('q', options.q);
    }
    if (options?.categoryId) {
      params = params.set('categoryId', options.categoryId);
    }
    
    return this.http.get<PageResponse<PostSummaryResponse>>(
      `${this.domainApiUrl}/posts/search`,
      { params }
    );
  }

  /**
   * Get featured posts for current domain's blog
   */
  getFeaturedPostsByDomain(page = 0, size = 5): Observable<PageResponse<PostSummaryResponse>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PageResponse<PostSummaryResponse>>(
      `${this.domainApiUrl}/posts/featured`,
      { params }
    );
  }

  // ==========================================
  // Legacy slug-based endpoints (backward compatible)
  // ==========================================

  // Config
  getBlogConfig(blogSlug: string): Observable<BlogConfigResponse> {
    return this.http.get<BlogConfigResponse>(`${this.baseUrl}/config/${blogSlug}`);
  }

  // Posts
  getPosts(blogSlug: string, page = 0, size = 10): Observable<PageResponse<PostSummaryResponse>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PageResponse<PostSummaryResponse>>(
      `${this.baseUrl}/posts/${blogSlug}`,
      { params }
    );
  }

  searchPosts(blogSlug: string, options?: { q?: string; categoryId?: string; page?: number; size?: number }): Observable<PageResponse<PostSummaryResponse>> {
    let params = new HttpParams()
      .set('page', (options?.page ?? 0).toString())
      .set('size', (options?.size ?? 10).toString());
    
    if (options?.q) {
      params = params.set('q', options.q);
    }
    if (options?.categoryId) {
      params = params.set('categoryId', options.categoryId);
    }
    
    return this.http.get<PageResponse<PostSummaryResponse>>(
      `${this.baseUrl}/posts/${blogSlug}/search`,
      { params }
    );
  }

  getPost(blogSlug: string, postSlug: string): Observable<PostResponse> {
    return this.http.get<PostResponse>(`${this.baseUrl}/posts/${blogSlug}/${postSlug}`);
  }

  // Categories
  getCategories(blogSlug: string): Observable<CategoryResponse[]> {
    return this.http.get<CategoryResponse[]>(`${this.publicV1Url}/blogs/${blogSlug}/categories`);
  }

  getFeaturedCategories(blogSlug: string): Observable<CategoryResponse[]> {
    return this.http.get<CategoryResponse[]>(`${this.publicV1Url}/blogs/${blogSlug}/categories/featured`);
  }

  getPopularCategories(blogSlug: string, limit = 10): Observable<CategoryResponse[]> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<CategoryResponse[]>(
      `${this.publicV1Url}/blogs/${blogSlug}/categories/popular`,
      { params }
    );
  }

  // Contact
  submitContactMessage(blogSlug: string, request: ContactMessageRequest): Observable<void> {
    return this.http.post<void>(`${this.publicV1Url}/blogs/${blogSlug}/contact`, request);
  }

  // Products
  getPostProducts(blogSlug: string, postSlug: string): Observable<PostProductResponse[]> {
    return this.http.get<PostProductResponse[]>(
      `${this.baseUrl}/blogs/${blogSlug}/posts/${postSlug}/products`
    );
  }

  trackLinkClick(blogSlug: string, linkId: string): Observable<void> {
    return this.http.post<void>(
      `${this.baseUrl}/blogs/${blogSlug}/links/${linkId}/click`,
      {}
    );
  }

  // Files
  getFileUrl(fileId: string): string {
    return `${this.baseUrl}/files/${fileId}`;
  }

  // Analytics
  trackEvent(event: AnalyticsEventRequest): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/analytics/event`, event);
  }
}
