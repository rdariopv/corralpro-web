import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { FarmBrandingService } from '../core/services/farm-branding.service';

@Component({
  selector: 'app-ranch-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen bg-ranch-bg text-ranch-ink relative overflow-x-hidden">
      <!-- Top Ranch Header (all resolutions) -->
      <header class="bg-ranch-surface border-b-[1.5px] border-ranch-border px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-30">
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            (click)="toggleDrawer()"
            class="ranch-btn-secondary px-3 min-h-[44px] border-ranch-border hover:border-ranch-primary"
            [attr.aria-expanded]="drawerOpen()"
            aria-label="Alternar menú lateral">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-ranch-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span class="hidden sm:inline text-sm font-bold">{{ drawerOpen() ? 'Cerrar menú' : 'Menú' }}</span>
          </button>

          @if (brandingService.logoUrl(); as logo) {
            <img [src]="logo" alt="Logo finca" class="w-10 h-10 rounded-xl object-cover border border-ranch-border shrink-0" />
          } @else {
            <div class="w-10 h-10 rounded-xl bg-ranch-primary text-white font-extrabold flex items-center justify-center text-sm shrink-0">CP</div>
          }

          <div class="min-w-0">
            <!-- Web / Desktop: farm.name; Compact view: farm.nickname -->
            <p class="hidden md:block font-extrabold text-lg leading-tight truncate">
              {{ brandingService.branding()?.name || brandingService.displayName() }}
            </p>
            <p class="md:hidden font-extrabold text-base leading-tight truncate">
              {{ brandingService.displayName() }}
            </p>
            <p class="text-xs text-solar-muted truncate">
              {{ brandingService.branding()?.nickname || 'CorralPro' }} · Gestión Ganadera
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          @if (brandingService.branding(); as farm) {
            @if (farm.subscriptionStatus === 'Trial') {
              <a routerLink="/billing"
                 class="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-ranch-secondary-light border border-ranch-secondary px-3 py-1.5 text-xs font-bold text-ranch-secondary">
                Trial · {{ brandingService.trialDaysRemaining() }}d
              </a>
            } @else if (farm.subscriptionStatus === 'Expired') {
              <a routerLink="/billing"
                 class="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-solar-danger-soft border border-ranch-danger px-3 py-1.5 text-xs font-bold text-ranch-danger">
                Suscripción vencida
              </a>
            }
          }
          <span class="hidden lg:inline text-xs font-semibold text-solar-muted px-2">
            {{ authService.currentUser()?.fullName || 'Usuario' }}
          </span>
        </div>
      </header>

      <!-- Dark Backdrop with Fade (Android Fragment style) -->
      <div
        (click)="closeDrawer()"
        [class.opacity-100]="drawerOpen()"
        [class.pointer-events-auto]="drawerOpen()"
        [class.opacity-0]="!drawerOpen()"
        [class.pointer-events-none]="!drawerOpen()"
        class="fixed inset-0 bg-black/45 z-40 transition-opacity duration-300 ease-android-fragment">
      </div>

      <!-- Slide-over Android Fragment-style Drawer -->
      <aside
        [class.translate-x-0]="drawerOpen()"
        [class.-translate-x-full]="!drawerOpen()"
        class="fixed top-0 left-0 h-full w-80 max-w-[85vw] bg-ranch-surface border-r-[1.5px] border-ranch-border p-5 flex flex-col justify-between z-50 shadow-2xl transform transition-transform duration-300 ease-android-fragment">
        <div class="space-y-5 overflow-y-auto">
          <div class="flex items-center justify-between gap-3 pb-4 border-b border-ranch-border">
            <div class="flex items-center gap-3 min-w-0">
              @if (brandingService.logoUrl(); as logo) {
                <img [src]="logo" alt="Logo finca" class="w-11 h-11 rounded-xl object-cover border border-ranch-border shrink-0" />
              } @else {
                <div class="w-11 h-11 rounded-xl bg-ranch-primary text-white font-extrabold flex items-center justify-center shrink-0">CP</div>
              }
              <div class="min-w-0">
                <p class="font-extrabold text-base truncate">{{ brandingService.branding()?.name || brandingService.displayName() }}</p>
                <p class="text-xs text-ranch-secondary font-semibold truncate">{{ brandingService.displayName() }}</p>
              </div>
            </div>
            <button type="button" (click)="closeDrawer()" class="ranch-btn-secondary min-h-[38px] px-2.5 text-xs">
              ✕
            </button>
          </div>

          @if (brandingService.branding(); as farm) {
            @if (farm.subscriptionStatus === 'Trial') {
              <a routerLink="/billing" (click)="closeDrawer()"
                 class="block rounded-lg bg-ranch-secondary-light border border-ranch-secondary px-3.5 py-2.5 text-sm">
                <span class="font-bold text-ranch-secondary block">Trial 45 días activo</span>
                <span class="text-ranch-ink tabular-nums">Quedan {{ brandingService.trialDaysRemaining() }} días · Activar QR</span>
              </a>
            } @else if (farm.subscriptionStatus === 'Expired') {
              <a routerLink="/billing" (click)="closeDrawer()"
                 class="block rounded-lg bg-solar-danger-soft border border-ranch-danger px-3.5 py-2.5 text-sm">
                <span class="font-bold text-ranch-danger block">Suscripción vencida</span>
                <span class="text-ranch-ink">Pagar por QR para habilitar registros</span>
              </a>
            }
          }

          <nav class="space-y-1.5" aria-label="Navegación principal">
            <a routerLink="/dashboard" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
               (click)="closeDrawer()"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
              Resumen Diario
            </a>
            <a routerLink="/animals" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
               (click)="closeDrawer()"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
              Hato, Lotes y Kardex
            </a>
            <a routerLink="/farm-events" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
               (click)="closeDrawer()"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
              Bitácora del Predio
            </a>
            <a routerLink="/paddocks" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
               (click)="closeDrawer()"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
              Potreros (Leaflet)
            </a>
            <a routerLink="/audits" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
               (click)="closeDrawer()"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
              Auditorías y Fotos
            </a>
            <a routerLink="/billing" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
               (click)="closeDrawer()"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
              Branding y Pagos QR
            </a>
          </nav>
        </div>

        <div class="pt-4 mt-6 border-t border-ranch-border flex items-center justify-between gap-2">
          <div class="min-w-0">
            <p class="text-sm font-bold truncate">{{ authService.currentUser()?.fullName || 'Usuario' }}</p>
            <p class="text-xs text-ranch-secondary font-semibold">{{ authService.currentUser()?.role || 'Owner' }}</p>
          </div>
          <button type="button" (click)="authService.logout()" class="ranch-btn-secondary px-3 min-h-[40px] text-sm">
            Salir
          </button>
        </div>
      </aside>

      <!-- Main Workspace with subtle Android Fragment shift/scale when Drawer opens -->
      <main
        [class.translate-x-4]="drawerOpen()"
        [class.scale-[0.99]]="drawerOpen()"
        class="p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto transition-transform duration-300 ease-android-fragment origin-left">
        <router-outlet />
      </main>
    </div>
  `
})
export class RanchShellComponent {
  readonly authService = inject(AuthService);
  readonly brandingService = inject(FarmBrandingService);
  readonly drawerOpen = signal(false);

  toggleDrawer(): void {
    this.drawerOpen.set(!this.drawerOpen());
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
  }
}

export const RanchLayout = RanchShellComponent;
