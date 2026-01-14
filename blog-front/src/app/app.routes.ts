import { Routes } from '@angular/router';
import { authGuard, guestGuard, superAdminGuard } from './core/guards';

export const routes: Routes = [
  // Public Routes with layout
  {
    path: '',
    loadComponent: () =>
      import('./features/public/layout/public-layout.component').then(
        (m) => m.PublicLayoutComponent
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/public/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'post/:slug',
        loadComponent: () =>
          import('./features/public/post-detail/post-detail.component').then(
            (m) => m.PostDetailComponent
          ),
      },
      {
        path: 'sobre',
        loadComponent: () =>
          import('./features/public/pages/about-page.component').then(
            (m) => m.AboutPageComponent
          ),
      },
      {
        path: 'contato',
        loadComponent: () =>
          import('./features/public/pages/contact-page.component').then(
            (m) => m.ContactPageComponent
          ),
      },
    ],
  },

  // Admin Routes
  {
    path: 'admin/login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/admin/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/admin/layout/admin-layout.component').then(
        (m) => m.AdminLayoutComponent
      ),
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/admin/dashboard/dashboard.component').then(
            (m) => m.DashboardComponent
          ),
      },
      {
        path: 'posts/:blogSlug/new',
        loadComponent: () =>
          import('./features/admin/posts/post-form/post-form.component').then(
            (m) => m.PostFormComponent
          ),
      },
      {
        path: 'posts/:blogSlug/:postSlug/edit',
        loadComponent: () =>
          import('./features/admin/posts/post-form/post-form.component').then(
            (m) => m.PostFormComponent
          ),
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/admin/products/product-list/product-list.component').then(
            (m) => m.ProductListComponent
          ),
      },
      {
        path: 'files',
        loadComponent: () =>
          import('./features/admin/files/file-manager.component').then(
            (m) => m.FileManagerComponent
          ),
      },
      {
        path: 'blogs',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/admin/blogs/blog-list/blog-list.component').then(
            (m) => m.BlogListComponent
          ),
      },
      {
        path: 'blogs/new',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/admin/blogs/blog-form/blog-form.component').then(
            (m) => m.BlogFormComponent
          ),
      },
      {
        path: 'blogs/:slug',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/admin/blogs/blog-detail/blog-detail.component').then(
            (m) => m.BlogDetailComponent
          ),
      },
      {
        path: 'blogs/:slug/products/:productId',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/admin/blogs/product-detail/product-detail.component').then(
            (m) => m.ProductDetailComponent
          ),
      },
      {
        path: 'variables',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/admin/variables/variable-list.component').then(
            (m) => m.VariableListComponent
          ),
      },
      {
        path: 'theme-editor',
        canActivate: [superAdminGuard],
        loadComponent: () =>
          import('./features/admin/theme-editor/theme-editor.component').then(
            (m) => m.ThemeEditorComponent
          ),
      },
    ],
  },

  // Fallback
  {
    path: '**',
    redirectTo: '',
  },
];
