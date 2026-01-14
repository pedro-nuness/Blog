import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  BlogConfigResponse,
  PostSummaryResponse,
  PostResponse,
  PageResponse,
  PostProductResponse,
  AnalyticsEventRequest,
} from '../models';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class PublicApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/public/v1`;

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

  getPost(blogSlug: string, postSlug: string): Observable<PostResponse> {
    return this.http.get<PostResponse>(`${this.baseUrl}/posts/${blogSlug}/${postSlug}`);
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
