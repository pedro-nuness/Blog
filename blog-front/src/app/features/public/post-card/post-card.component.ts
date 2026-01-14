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
        <a [routerLink]="['/post', post.slug]" class="post-image-link">
          <div class="post-image">
            <img 
              [src]="getImageUrl(post.featuredImageId)" 
              [alt]="post.title"
              loading="lazy"
            />
          </div>
        </a>
      } @else {
        <a [routerLink]="['/post', post.slug]" class="post-image-link">
          <div class="post-image placeholder">
            <span class="material-symbols-outlined">article</span>
          </div>
        </a>
      }
      
      <div class="post-content">
        @if (post.categories && post.categories.length > 0) {
          <div class="post-categories">
            @for (category of post.categories.slice(0, 2); track category) {
              <span class="category-tag">{{ category }}</span>
            }
          </div>
        }
        
        <h2 class="post-title">
          <a [routerLink]="['/post', post.slug]">{{ post.title }}</a>
        </h2>
        
        @if (post.excerpt) {
          <p class="post-excerpt">{{ post.excerpt }}</p>
        }
        
        <div class="post-meta">
          <div class="author-info">
            <span class="author-avatar">{{ getAuthorInitials() }}</span>
            <span class="author-name">{{ post.authorName }}</span>
          </div>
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
      display: flex;
      flex-direction: column;
      height: 100%;

      &:hover {
        transform: translateY(-4px);
        box-shadow: var(--shadow-lg, 0 8px 24px rgba(0, 0, 0, 0.12));

        .post-image img {
          transform: scale(1.05);
        }
      }
    }

    .post-image-link {
      display: block;
    }

    .post-image {
      aspect-ratio: 16/9;
      overflow: hidden;
      background: var(--background-color, #f5f5f5);

      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform var(--transition-slow, 0.5s);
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
      display: flex;
      flex-direction: column;
      flex: 1;
    }

    .post-categories {
      display: flex;
      gap: var(--spacing-xs, 0.25rem);
      flex-wrap: wrap;
      margin-bottom: var(--spacing-sm, 0.5rem);
    }

    .category-tag {
      display: inline-block;
      padding: var(--spacing-xs, 0.25rem) var(--spacing-sm, 0.5rem);
      background: var(--primary-color-light, rgba(102, 126, 234, 0.1));
      color: var(--primary-color, #667eea);
      border-radius: var(--border-radius-sm, 4px);
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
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
      margin: 0 0 auto;
      padding-bottom: var(--spacing-md, 1rem);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .post-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: var(--spacing-md, 1rem);
      border-top: 1px solid var(--border-color, #e0e0e0);
      font-size: 0.85rem;
      color: var(--text-muted, #888);
    }

    .author-info {
      display: flex;
      align-items: center;
      gap: var(--spacing-sm, 0.5rem);
    }

    .author-avatar {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      background: var(--gradient-primary, linear-gradient(135deg, #667eea 0%, #764ba2 100%));
      color: white;
      border-radius: 50%;
      font-size: 0.7rem;
      font-weight: 600;
    }

    .author-name {
      color: var(--text-color, #1a1a2e);
      font-weight: 500;
    }

    time {
      color: var(--text-muted, #888);
    }
  `,
})
export class PostCardComponent {
  @Input({ required: true }) post!: PostSummaryResponse;
  @Input({ required: true }) blogSlug!: string;

  getImageUrl(fileId: string): string {
    return `${environment.apiUrl}/api/v1/files/${fileId}/download`;
  }

  getAuthorInitials(): string {
    if (!this.post.authorName) return '?';
    const names = this.post.authorName.split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return names[0].substring(0, 2).toUpperCase();
  }
}
