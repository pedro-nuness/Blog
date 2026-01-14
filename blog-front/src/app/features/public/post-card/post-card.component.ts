import { Component, Input } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PostSummaryResponse } from '../../../core/models';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe],
  template: `
    <article class="post-card">
      @if (post.featuredImageId) {
        <div class="post-image">
          <img 
            [src]="getImageUrl(post.featuredImageId)" 
            [alt]="post.title"
            loading="lazy"
          />
        </div>
      } @else {
        <div class="post-image placeholder">
          <span class="material-symbols-outlined">article</span>
        </div>
      }
      
      <div class="post-content">
        <h2 class="post-title">
          <a [routerLink]="['/post', post.slug]">{{ post.title }}</a>
        </h2>
        
        @if (post.excerpt) {
          <p class="post-excerpt">{{ post.excerpt }}</p>
        }
        
        <div class="post-meta">
          <span class="author">{{ post.authorName }}</span>
          <span class="separator">•</span>
          <time [dateTime]="post.publishedAt">
            {{ post.publishedAt | date:'dd MMM yyyy' }}
          </time>
        </div>
      </div>
    </article>
  `,
  styles: `
    .post-card {
      background: var(--surface-color, white);
      border-radius: var(--border-radius-lg, 12px);
      overflow: hidden;
      box-shadow: var(--shadow-sm, 0 2px 8px rgba(0, 0, 0, 0.08));
      transition: transform var(--transition-normal, 0.2s), box-shadow var(--transition-normal, 0.2s);

      &:hover {
        transform: translateY(-4px);
        box-shadow: var(--shadow-lg, 0 8px 24px rgba(0, 0, 0, 0.12));
      }
    }

    .post-image {
      aspect-ratio: 16/9;
      overflow: hidden;
      background: var(--background-color, #f5f5f5);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      &.placeholder {
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
        
        span {
          font-size: 3rem;
          color: white;
        }
      }
    }

    .post-content {
      padding: var(--spacing-lg, 1.5rem);
    }

    .post-title {
      font-size: 1.25rem;
      margin: 0 0 0.75rem;
      line-height: 1.3;

      a {
        color: var(--text-color, #1a1a2e);
        text-decoration: none;
        transition: color var(--transition-fast, 0.15s);
        
        &:hover {
          color: var(--primary-color, #667eea);
        }
      }
    }

    .post-excerpt {
      color: var(--text-secondary, #666);
      font-size: 0.95rem;
      line-height: var(--line-height-base, 1.6);
      margin: 0 0 1rem;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .post-meta {
      display: flex;
      align-items: center;
      gap: var(--spacing-sm, 0.5rem);
      font-size: 0.85rem;
      color: var(--text-muted, #888);

      .separator {
        color: var(--border-color, #ccc);
      }
    }
  `,
})
export class PostCardComponent {
  @Input({ required: true }) post!: PostSummaryResponse;
  @Input({ required: true }) blogSlug!: string;

  getImageUrl(fileId: string): string {
    return `${environment.apiUrl}/api/v1/files/${fileId}/download`;
  }
}
