import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { authGuard } from './core/guards/auth.guard';
import { AppRoutes } from './shared/enums/app-routes-enum';
import { ConsumerShellComponent } from './features/consumer-shell/consumer-shell.component';

export const routes: Routes = [
  {
    path: AppRoutes.ADMIN,
    canActivate: [authGuard, adminGuard],
    loadChildren: () => import('./features/admin/admin.routing').then((a) => a.ADMIN),
  },
  {
    path: AppRoutes.HOME,
    component: ConsumerShellComponent,
    children: [
      {
        path: AppRoutes.HOME,
        redirectTo: `/${AppRoutes.CATALOG}`,
        pathMatch: 'full',
      },
      {
        path: '',
        loadChildren: () => import('./features/auth/auth.routing').then((a) => a.AUTH),
      },
      {
        path: AppRoutes.CATALOG,
        loadChildren: () => import('./features/catalog/catalog.routing').then((c) => c.CATALOG),
      },
      {
        path: AppRoutes.FAVOURITE,
        loadChildren: () =>
          import('./features/favourites/favourites.routing').then((f) => f.FAVOURITE),
      },
      {
        path: AppRoutes.CART,
        loadChildren: () => import('./features/cart/cart.routing').then((c) => c.CART),
      },
      {
        path: AppRoutes.CHECKOUT,
        canActivate: [authGuard],
        loadChildren: () => import('./features/checkout/checkout.routing').then((c) => c.CHECKOUT),
      },
      {
        path: AppRoutes.ORDERS,
        canActivate: [authGuard],
        loadChildren: () => import('./features/orders/orders.routing').then((o) => o.ORDERS),
      },
      {
        path: AppRoutes.PAGE_NOT_FOUND,
        loadChildren: () =>
          import('./features/page-not-found/page-not-found.routing').then((r) => r.PAGE_NOT_FOUND),
        data: { preload: false },
      },
    ],
  },
];
