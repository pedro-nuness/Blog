import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { PublicApiService } from './public-api.service';
import { AnalyticsEventRequest } from '../models';

@Injectable({
  providedIn: 'root',
})
export class AnalyticsService {
  private readonly publicApi = inject(PublicApiService);
  private readonly platformId = inject(PLATFORM_ID);
  
  private currentBlogSlug: string | null = null;
  private currentPostSlug: string | null = null;
  private pageLoadTime: number = 0;
  private maxScrollPercentage = 0;
  private hasTrackedPageview = false;

  /**
   * Tracks a pageview event when a user visits a blog or post
   */
  trackPageview(blogSlug: string, postSlug?: string): void {
    if (!isPlatformBrowser(this.platformId)) return;

    this.currentBlogSlug = blogSlug;
    this.currentPostSlug = postSlug || null;
    this.pageLoadTime = Date.now();
    this.maxScrollPercentage = 0;
    this.hasTrackedPageview = true;

    const event: AnalyticsEventRequest = {
      blogSlug,
      postSlug,
      eventType: 'pageview',
      referrer: document.referrer || undefined,
      utmParams: this.getUtmParams(),
    };

    this.sendEvent(event);
    this.setupScrollTracking();
  }

  /**
   * Tracks time on page when user leaves
   */
  trackTimeOnPage(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (!this.currentBlogSlug || !this.hasTrackedPageview) return;

    const timeOnPage = Math.round((Date.now() - this.pageLoadTime) / 1000);
    
    if (timeOnPage < 2) return; // Ignore very short visits

    const event: AnalyticsEventRequest = {
      blogSlug: this.currentBlogSlug,
      postSlug: this.currentPostSlug || undefined,
      eventType: 'time_on_page',
      timeOnPage,
      scrollPercentage: this.maxScrollPercentage,
    };

    // Use sendBeacon for reliability when page is closing
    this.sendBeacon(event);
  }

  /**
   * Tracks a click event on affiliate links
   */
  trackLinkClick(blogSlug: string, postSlug: string, linkId: string): void {
    if (!isPlatformBrowser(this.platformId)) return;

    // Call the click tracking endpoint
    this.publicApi.trackLinkClick(blogSlug, linkId).subscribe({
      next: () => console.debug('Link click tracked:', linkId),
      error: (err) => console.error('Failed to track link click:', err),
    });
  }

  private setupScrollTracking(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrollPercent = docHeight > 0 ? Math.round((scrollTop / docHeight) * 100) : 0;
      
      if (scrollPercent > this.maxScrollPercentage) {
        this.maxScrollPercentage = Math.min(scrollPercent, 100);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    // Clean up on page unload
    window.addEventListener('beforeunload', () => {
      this.trackTimeOnPage();
      window.removeEventListener('scroll', handleScroll);
    });
  }

  private getUtmParams(): Record<string, string> | undefined {
    if (!isPlatformBrowser(this.platformId)) return undefined;

    const urlParams = new URLSearchParams(window.location.search);
    const utmParams: Record<string, string> = {};
    
    const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    utmKeys.forEach(key => {
      const value = urlParams.get(key);
      if (value) {
        utmParams[key] = value;
      }
    });

    return Object.keys(utmParams).length > 0 ? utmParams : undefined;
  }

  private sendEvent(event: AnalyticsEventRequest): void {
    this.publicApi.trackEvent(event).subscribe({
      error: (err) => console.debug('Analytics event failed:', err),
    });
  }

  private sendBeacon(event: AnalyticsEventRequest): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const url = `${this.publicApi['baseUrl']}/analytics/event`;
    const blob = new Blob([JSON.stringify(event)], { type: 'application/json' });
    
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, blob);
    } else {
      // Fallback for older browsers
      this.sendEvent(event);
    }
  }

  /**
   * Reset tracking state (call when navigating away)
   */
  reset(): void {
    this.trackTimeOnPage();
    this.currentBlogSlug = null;
    this.currentPostSlug = null;
    this.hasTrackedPageview = false;
    this.maxScrollPercentage = 0;
  }
}
