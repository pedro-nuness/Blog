import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { isPlatformServer } from '@angular/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  BlogResponse,
  CreateBlogRequest,
  UpdateBlogRequest,
  PostResponse,
  CreatePostRequest,
  UpdatePostRequest,
  PageResponse,
  FileResponse,
  VariableResponse,
  VariableRequest,
  ProductResponse,
  CreateProductRequest,
  UpdateProductRequest,
  PostProductResponse,
  AddProductToPostRequest,
  StoreResponse,
  CreateStoreRequest,
  UpdateStoreRequest,
  ProductLinkResponse,
  CreateProductLinkRequest,
  UpdateProductLinkRequest,
  BlogStatsResponse,
  DashboardStatsResponse,
  ContactMessageResponse,
  CategoryResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from '../models';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  
  private get baseUrl(): string {
    const apiBase = isPlatformServer(this.platformId)
      ? (environment.ssrApiUrl || environment.apiUrl)
      : environment.apiUrl;
    return `${apiBase}/api/admin/v1`;
  }

  // ============ BLOGS ============
  getBlogs(): Observable<BlogResponse[]> {
    return this.http.get<BlogResponse[]>(`${this.baseUrl}/blogs`);
  }

  getBlog(slug: string): Observable<BlogResponse> {
    return this.http.get<BlogResponse>(`${this.baseUrl}/blogs/${slug}`);
  }

  createBlog(request: CreateBlogRequest): Observable<BlogResponse> {
    return this.http.post<BlogResponse>(`${this.baseUrl}/blogs`, request);
  }

  updateBlog(slug: string, request: UpdateBlogRequest): Observable<BlogResponse> {
    return this.http.patch<BlogResponse>(`${this.baseUrl}/blogs/${slug}`, request);
  }

  updateThemeConfig(slug: string, themeConfig: Record<string, unknown>): Observable<void> {
    return this.http.put<void>(`${this.baseUrl}/blogs/${slug}/theme`, themeConfig);
  }

  deleteBlog(slug: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/blogs/${slug}`);
  }

  // ============ POSTS ============
  getPosts(blogSlug: string, page = 0, size = 20): Observable<PageResponse<PostResponse>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<PageResponse<PostResponse>>(
      `${this.baseUrl}/blogs/${blogSlug}/posts`,
      { params }
    );
  }

  getPost(blogSlug: string, postSlug: string): Observable<PostResponse> {
    return this.http.get<PostResponse>(`${this.baseUrl}/blogs/${blogSlug}/posts/${postSlug}`);
  }

  createPost(blogSlug: string, request: CreatePostRequest): Observable<PostResponse> {
    return this.http.post<PostResponse>(`${this.baseUrl}/blogs/${blogSlug}/posts`, request);
  }

  updatePost(blogSlug: string, postSlug: string, request: UpdatePostRequest): Observable<PostResponse> {
    return this.http.patch<PostResponse>(
      `${this.baseUrl}/blogs/${blogSlug}/posts/${postSlug}`,
      request
    );
  }

  publishPost(blogSlug: string, postSlug: string): Observable<PostResponse> {
    return this.http.post<PostResponse>(
      `${this.baseUrl}/blogs/${blogSlug}/posts/${postSlug}/publish`,
      {}
    );
  }

  deletePost(blogSlug: string, postSlug: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/blogs/${blogSlug}/posts/${postSlug}`);
  }

  // ============ FILES ============
  getFiles(page: number = 0, size: number = 20, search?: string, type?: string): Observable<PageResponse<FileResponse>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (search) params = params.set('search', search);
    if (type) params = params.set('type', type);
    return this.http.get<PageResponse<FileResponse>>(`${this.baseUrl}/files`, { params });
  }

  uploadFile(file: File): Observable<FileResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<FileResponse>(`${this.baseUrl}/files`, formData);
  }

  getFile(fileId: string): Observable<FileResponse> {
    return this.http.get<FileResponse>(`${this.baseUrl}/files/${fileId}`);
  }

  deleteFile(fileId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/files/${fileId}`);
  }

  // ============ VARIABLES ============
  getGlobalVariables(): Observable<VariableResponse[]> {
    return this.http.get<VariableResponse[]>(`${this.baseUrl}/variables/global`);
  }

  getBlogVariables(blogId: string): Observable<VariableResponse[]> {
    return this.http.get<VariableResponse[]>(`${this.baseUrl}/variables/blog/${blogId}`);
  }

  updateVariable(request: VariableRequest): Observable<VariableResponse> {
    return this.http.patch<VariableResponse>(`${this.baseUrl}/variables`, request);
  }

  batchUpdateVariables(requests: VariableRequest[]): Observable<VariableResponse[]> {
    return this.http.patch<VariableResponse[]>(`${this.baseUrl}/variables/batch`, requests);
  }

  deleteVariable(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/variables/${id}`);
  }

  // ============ PRODUCTS ============
  getProducts(blogSlug: string, page = 0, size = 20, activeOnly = false, search?: string): Observable<PageResponse<ProductResponse>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString())
      .set('activeOnly', activeOnly.toString());
    if (search) {
      params = params.set('search', search);
    }
    return this.http.get<PageResponse<ProductResponse>>(
      `${this.baseUrl}/blogs/${blogSlug}/products`,
      { params }
    );
  }

  getProduct(blogSlug: string, productId: string): Observable<ProductResponse> {
    return this.http.get<ProductResponse>(`${this.baseUrl}/blogs/${blogSlug}/products/${productId}`);
  }

  createProduct(blogSlug: string, request: CreateProductRequest): Observable<ProductResponse> {
    return this.http.post<ProductResponse>(`${this.baseUrl}/blogs/${blogSlug}/products`, request);
  }

  updateProduct(blogSlug: string, productId: string, request: UpdateProductRequest): Observable<ProductResponse> {
    return this.http.put<ProductResponse>(
      `${this.baseUrl}/blogs/${blogSlug}/products/${productId}`,
      request
    );
  }

  deleteProduct(blogSlug: string, productId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/blogs/${blogSlug}/products/${productId}`);
  }

  // ============ POST PRODUCTS ============
  getPostProducts(blogSlug: string, postSlug: string): Observable<PostProductResponse[]> {
    return this.http.get<PostProductResponse[]>(
      `${this.baseUrl}/blogs/${blogSlug}/posts/${postSlug}/products`
    );
  }

  addProductToPost(blogSlug: string, postSlug: string, request: AddProductToPostRequest): Observable<PostProductResponse> {
    return this.http.post<PostProductResponse>(
      `${this.baseUrl}/blogs/${blogSlug}/posts/${postSlug}/products`,
      request
    );
  }

  updatePostProduct(blogSlug: string, postSlug: string, productId: string, request: AddProductToPostRequest): Observable<PostProductResponse> {
    return this.http.put<PostProductResponse>(
      `${this.baseUrl}/blogs/${blogSlug}/posts/${postSlug}/products/${productId}`,
      request
    );
  }

  removeProductFromPost(blogSlug: string, postSlug: string, productId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/blogs/${blogSlug}/posts/${postSlug}/products/${productId}`
    );
  }

  // ============ PRODUCT LINKS ============
  getProductLinks(blogSlug: string, productId: string): Observable<ProductLinkResponse[]> {
    return this.http.get<ProductLinkResponse[]>(
      `${this.baseUrl}/blogs/${blogSlug}/products/${productId}/links`
    );
  }

  addProductLink(blogSlug: string, productId: string, request: CreateProductLinkRequest): Observable<ProductLinkResponse> {
    return this.http.post<ProductLinkResponse>(
      `${this.baseUrl}/blogs/${blogSlug}/products/${productId}/links`,
      request
    );
  }

  updateProductLink(
    blogSlug: string,
    productId: string,
    linkId: string,
    request: UpdateProductLinkRequest
  ): Observable<ProductLinkResponse> {
    return this.http.put<ProductLinkResponse>(
      `${this.baseUrl}/blogs/${blogSlug}/products/${productId}/links/${linkId}`,
      request
    );
  }

  removeProductLink(blogSlug: string, productId: string, linkId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/blogs/${blogSlug}/products/${productId}/links/${linkId}`
    );
  }

  // ============ STORES ============
  getStores(): Observable<StoreResponse[]> {
    return this.http.get<StoreResponse[]>(`${this.baseUrl}/stores`);
  }

  getStore(storeId: string): Observable<StoreResponse> {
    return this.http.get<StoreResponse>(`${this.baseUrl}/stores/${storeId}`);
  }

  createStore(request: CreateStoreRequest): Observable<StoreResponse> {
    return this.http.post<StoreResponse>(`${this.baseUrl}/stores`, request);
  }

  updateStore(storeId: string, request: UpdateStoreRequest): Observable<StoreResponse> {
    return this.http.put<StoreResponse>(`${this.baseUrl}/stores/${storeId}`, request);
  }

  deleteStore(storeId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/stores/${storeId}`);
  }

  // ============ STATS ============
  getDashboardStats(days = 30): Observable<DashboardStatsResponse> {
    const params = new HttpParams().set('days', days.toString());
    return this.http.get<DashboardStatsResponse>(`${this.baseUrl}/stats/dashboard`, { params });
  }

  getBlogStats(blogSlug: string, days = 30): Observable<BlogStatsResponse> {
    const params = new HttpParams().set('days', days.toString());
    return this.http.get<BlogStatsResponse>(`${this.baseUrl}/stats/blogs/${blogSlug}`, { params });
  }

  // ============ CONTACT MESSAGES ============
  getContactMessages(blogSlug: string, page = 0, size = 20, status?: string): Observable<PageResponse<ContactMessageResponse>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<PageResponse<ContactMessageResponse>>(
      `${this.baseUrl}/blogs/${blogSlug}/contact-messages`,
      { params }
    );
  }

  getContactMessage(blogSlug: string, messageId: string): Observable<ContactMessageResponse> {
    return this.http.get<ContactMessageResponse>(
      `${this.baseUrl}/blogs/${blogSlug}/contact-messages/${messageId}`
    );
  }

  updateContactMessage(blogSlug: string, messageId: string, updates: { status?: string; adminNotes?: string }): Observable<ContactMessageResponse> {
    return this.http.patch<ContactMessageResponse>(
      `${this.baseUrl}/blogs/${blogSlug}/contact-messages/${messageId}`,
      updates
    );
  }

  deleteContactMessage(blogSlug: string, messageId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/blogs/${blogSlug}/contact-messages/${messageId}`
    );
  }

  countPendingContactMessages(blogSlug: string): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(
      `${this.baseUrl}/blogs/${blogSlug}/contact-messages/count/pending`
    );
  }

  // ============ CATEGORIES ============
  getCategories(blogSlug: string, filters?: { forPosts?: boolean; forProducts?: boolean }): Observable<CategoryResponse[]> {
    let url = `${this.baseUrl}/blogs/${blogSlug}/categories`;
    const params: string[] = [];
    if (filters?.forPosts) {
      params.push('forPosts=true');
    }
    if (filters?.forProducts) {
      params.push('forProducts=true');
    }
    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }
    return this.http.get<PageResponse<CategoryResponse>>(url)
      .pipe(
        map(response => response.content)
      );
  }

  getCategory(blogSlug: string, categoryId: string): Observable<CategoryResponse> {
    return this.http.get<CategoryResponse>(`${this.baseUrl}/blogs/${blogSlug}/categories/${categoryId}`);
  }

  createCategory(blogSlug: string, request: CreateCategoryRequest): Observable<CategoryResponse> {
    return this.http.post<CategoryResponse>(`${this.baseUrl}/blogs/${blogSlug}/categories`, request);
  }

  updateCategory(blogSlug: string, categoryId: string, request: UpdateCategoryRequest): Observable<CategoryResponse> {
    return this.http.put<CategoryResponse>(`${this.baseUrl}/blogs/${blogSlug}/categories/${categoryId}`, request);
  }

  deleteCategory(blogSlug: string, categoryId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/blogs/${blogSlug}/categories/${categoryId}`);
  }
}
