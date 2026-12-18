import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { RanchShellComponent } from './shared/ranch-shell.component';

export const routes: Routes = [
  {
    path: 'auth/login',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent)
  },
  {
    path: 'auth/register',
    loadComponent: () => import('./features/auth/register-farm.component').then((m) => m.RegisterFarmComponent)
  },
  {
    path: 'superadmin',
    loadComponent: () => import('./features/superadmin/superadmin.component').then((m) => m.SuperAdminComponent)
  },
  {
    path: 'admin/licenses',
    loadComponent: () => import('./features/superadmin/superadmin.component').then((m) => m.SuperAdminComponent)
  },
  {
    path: '',
    component: RanchShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
      },
      {
        path: 'animals',
        loadComponent: () => import('./features/animals/animals-list.component').then((m) => m.AnimalsListComponent)
      },
      {
        path: 'animals/:id/kardex',
        loadComponent: () => import('./features/animals/animal-kardex.component').then((m) => m.AnimalKardexComponent)
      },
      {
        path: 'farm-events',
        loadComponent: () => import('./features/farm-events/farm-events.component').then((m) => m.FarmEventsComponent)
      },
      {
        path: 'paddocks',
        loadComponent: () => import('./features/paddocks/paddocks-map.component').then((m) => m.PaddocksMapComponent)
      },
      {
        path: 'audits',
        loadComponent: () => import('./features/audits/audits-list.component').then((m) => m.AuditsListComponent)
      },
      {
        path: 'billing',
        loadComponent: () => import('./features/billing/billing.component').then((m) => m.BillingComponent)
      },
      {
        path: 'users',
        loadComponent: () => import('./features/users/farm-users.component').then((m) => m.FarmUsersComponent)
      },
      {
        path: 'roles',
        loadComponent: () => import('./features/roles/farm-roles.component').then((m) => m.FarmRolesComponent)
      }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
