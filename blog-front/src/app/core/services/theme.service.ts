import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BlogConfigResponse } from '../models';

/**
 * Service responsible for applying CSS variables from the backend to the document.
 * This enables white-label customization where each blog can have its own theme.
 */
@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly platformId = inject(PLATFORM_ID);
  private appliedVariables: string[] = [];

  /**
   * Apply CSS variables from blog configuration to the document root.
   * This enables white-label theming where styles are controlled by backend variables.
   */
  applyBlogTheme(config: BlogConfigResponse): void {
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
        // Ensure the key starts with --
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
   * Clear all applied theme variables from the document
   */
  clearTheme(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const root = document.documentElement;
    
    this.appliedVariables.forEach(key => {
      root.style.removeProperty(key);
    });
    
    this.appliedVariables = [];
  }

  /**
   * Get the current value of a CSS variable
   */
  getVariable(key: string): string | null {
    if (!isPlatformBrowser(this.platformId)) {
      return null;
    }

    const cssKey = key.startsWith('--') ? key : `--${key}`;
    return getComputedStyle(document.documentElement).getPropertyValue(cssKey).trim() || null;
  }

  /**
   * Set a single CSS variable
   */
  setVariable(key: string, value: string): void {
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
