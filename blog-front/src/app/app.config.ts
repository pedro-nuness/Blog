import { ApplicationConfig, provideBrowserGlobalErrorListeners, APP_INITIALIZER, inject } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { authInterceptor, errorInterceptor, domainInterceptor } from './core/interceptors';
import { BlogThemeService } from './core/services';

/**
 * Initialize the blog theme service on app startup.
 * This loads the blog configuration based on the current domain.
 */
function initializeBlogTheme(): () => Promise<void> {
  const blogThemeService = inject(BlogThemeService);
  return () => firstValueFrom(blogThemeService.initialize()).then(() => {});
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(
      withFetch(),
      withInterceptors([domainInterceptor, authInterceptor, errorInterceptor])
    ),
    provideClientHydration(withEventReplay()),
    {
      provide: APP_INITIALIZER,
      useFactory: initializeBlogTheme,
      multi: true,
    },
  ]
};
