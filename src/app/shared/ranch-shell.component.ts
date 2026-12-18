import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { FarmBrandingService } from '../core/services/farm-branding.service';
import { SubscriptionStateService } from '../core/services/subscription-state.service';
import { SubscriptionLockScreenComponent } from './subscription-lock-screen.component';

@Component({
  selector: 'app-ranch-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, SubscriptionLockScreenComponent],
  template: `
    <div class="min-h-screen bg-ranch-bg text-ranch-ink flex flex-col">
      <!-- Verified License Toast -->
      @if (subscriptionState.verifiedToastVisible()) {
        <div class="fixed bottom-5 right-5 z-50 rounded-xl bg-ranch-primary text-white px-5 py-3.5 shadow-xl border border-white/20 font-extrabold text-sm flex items-center gap-2">
          <span>✓</span>
          <span>Licencia Verificada — ¡Bienvenido de vuelta!</span>
        </div>
      }

      <!-- Lock Overlay when license requires activation -->
      @if (subscriptionState.isLocked()) {
        <app-subscription-lock-screen />
      }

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
            <span class="hidden sm:inline text-sm font-bold">{{ drawerOpen() ? 'Ocultar menú' : 'Menú' }}</span>
          </button>

          @if (brandingService.logoUrl(); as logo) {
            <img [src]="logo" alt="Logo finca" class="w-10 h-10 rounded-xl object-cover border border-ranch-border shrink-0" />
          } @else {
            <div class="w-10 h-10 rounded-xl bg-ranch-primary text-white font-extrabold flex items-center justify-center text-sm shrink-0">CP</div>
          }

          <div class="min-w-0">
            <!-- Web / Desktop: farm.name; Compact view: farm.nickname -->
            <div class="flex items-center gap-1.5 min-w-0">
              <p class="hidden md:block font-extrabold text-lg leading-tight truncate">
                {{ brandingService.branding()?.name || brandingService.displayName() }}
              </p>
              <p class="md:hidden font-extrabold text-base leading-tight truncate">
                {{ brandingService.displayName() }}
              </p>
              @if (subscriptionState.isVerified()) {
                <span
                  title="Licencia Verificada"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ranch-primary-light border border-ranch-primary text-ranch-primary text-[11px] font-extrabold shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
                  </svg>
                  <span class="hidden sm:inline">Verificada</span>
                </span>
              }
            </div>
            <p class="text-xs text-solar-muted truncate">
              {{ brandingService.branding()?.nickname || 'CorralPro' }} · Gestión Ganadera
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          @if (subscriptionState.isLocked()) {
            <a routerLink="/billing"
               class="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-solar-danger-soft border border-ranch-danger px-3 py-1.5 text-xs font-bold text-ranch-danger">
              Requiere Activación
            </a>
          }
          <span class="hidden lg:inline text-xs font-semibold text-solar-muted px-2">
            {{ authService.currentUser()?.fullName || 'Usuario' }}
          </span>
        </div>
      </header>

      <!-- Body container: Push/Dock on desktop (>= lg), Slide-over Fragment on mobile/tablet (< lg) -->
      <div class="flex-1 flex relative overflow-x-clip">
        <!-- Dark Backdrop with Fade (mobile/tablet overlay only) -->
        <div
          (click)="closeDrawer()"
          [class.opacity-100]="drawerOpen()"
          [class.pointer-events-auto]="drawerOpen()"
          [class.opacity-0]="!drawerOpen()"
          [class.pointer-events-none]="!drawerOpen()"
          class="lg:hidden fixed inset-0 bg-black/45 z-40 transition-opacity duration-300 ease-android-fragment">
        </div>

        <!-- Sidebar Drawer -->
        <aside
          [class.translate-x-0]="drawerOpen()"
          [class.-translate-x-full]="!drawerOpen()"
          [class.lg:w-72]="drawerOpen()"
          [class.lg:opacity-100]="drawerOpen()"
          [class.lg:border-r-[1.5px]]="drawerOpen()"
          [class.lg:w-0]="!drawerOpen()"
          [class.lg:opacity-0]="!drawerOpen()"
          [class.lg:border-r-0]="!drawerOpen()"
          class="fixed lg:sticky top-0 lg:top-[69px] left-0 h-full lg:h-[calc(100vh-69px)] w-72 max-w-[85vw] shrink-0 bg-ranch-surface border-r-[1.5px] border-ranch-border z-50 lg:z-20 shadow-2xl lg:shadow-none overflow-hidden transition-all duration-300 ease-android-fragment lg:translate-x-0">
          <div class="w-72 max-w-[85vw] h-full p-5 flex flex-col justify-between overflow-y-auto">
            <div class="space-y-5">
              <div class="flex items-center justify-between gap-3 pb-4 border-b border-ranch-border lg:hidden">
                <div class="flex items-center gap-3 min-w-0">
                  @if (brandingService.logoUrl(); as logo) {
                    <img [src]="logo" alt="Logo finca" class="w-10 h-10 rounded-xl object-cover border border-ranch-border shrink-0" />
                  } @else {
                    <div class="w-10 h-10 rounded-xl bg-ranch-primary text-white font-extrabold flex items-center justify-center shrink-0">CP</div>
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

              @if (subscriptionState.isVerified()) {
                <div class="rounded-lg bg-ranch-primary-light border border-ranch-primary px-3.5 py-2.5 text-xs font-extrabold text-ranch-primary flex items-center gap-2">
                  <span>✓</span>
                  <span>Licencia Verificada ({{ subscriptionState.status()?.planType }})</span>
                </div>
              }

              <nav class="space-y-1.5" aria-label="Navegación principal">
                <a routerLink="/dashboard" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
                   (click)="onNavSelect()"
                   class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  Resumen Diario
                </a>
                <a routerLink="/animals" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
                   (click)="onNavSelect()"
                   class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  Hato, Lotes y Kardex
                </a>
                <a routerLink="/farm-events" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
                   (click)="onNavSelect()"
                   class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  Bitácora del Predio
                </a>
                <a routerLink="/paddocks" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
                   (click)="onNavSelect()"
                   class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  Potreros (Leaflet)
                </a>
                <a routerLink="/audits" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
                   (click)="onNavSelect()"
                   class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  Auditorías y Fotos
                </a>
                <a routerLink="/billing" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
                   (click)="onNavSelect()"
                   class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  Configuración y Licencia
                </a>
                <a routerLink="/users" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
                   (click)="onNavSelect()"
                   class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  Equipo y Vaqueros
                </a>
                <a routerLink="/roles" routerLinkActive="bg-ranch-primary text-white border-ranch-primary"
                   (click)="onNavSelect()"
                   class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  Roles y Permisos
                </a>
              </nav>
            </div>

            <div class="pt-4 mt-6 border-t border-ranch-border flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="text-sm font-bold truncate">{{ authService.currentUser()?.fullName || 'Usuario' }}</p>
                <p class="text-xs text-ranch-secondary font-semibold">{{ authService.currentUser()?.role || 'Owner' }}</p>
              </div>
              <button type="button" (click)="logout()" class="ranch-btn-secondary px-3 min-h-[40px] text-sm">
                Salir
              </button>
            </div>
          </div>
        </aside>

        <!-- Main Workspace adapts smoothly to remaining width on desktop (no overlap!) -->
        <main
          [class.translate-x-3]="drawerOpen()"
          [class.scale-[0.99]]="drawerOpen()"
          class="flex-1 min-w-0 lg:translate-x-0 lg:scale-100 p-4 md:p-6 lg:p-8 transition-all duration-300 ease-android-fragment origin-left">
          <div class="max-w-7xl mx-auto w-full">
            <router-outlet />
          </div>
        </main>
      </div>
    </div>
  `
})
export class RanchShellComponent implements OnInit, OnDestroy {
  readonly authService = inject(AuthService);
  readonly brandingService = inject(FarmBrandingService);
  readonly subscriptionState = inject(SubscriptionStateService);
  readonly drawerOpen = signal(typeof window !== 'undefined' && window.innerWidth >= 1024);

  ngOnInit(): void {
    this.subscriptionState.refreshStatus();
  }

  ngOnDestroy(): void {
    this.subscriptionState.stopPolling();
  }

  toggleDrawer(): void {
    this.drawerOpen.set(!this.drawerOpen());
    if (typeof window !== 'undefined') {
      setTimeout(() => window.dispatchEvent(new Event('resize')), 310);
    }
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
    if (typeof window !== 'undefined') {
      setTimeout(() => window.dispatchEvent(new Event('resize')), 310);
    }
  }

  onNavSelect(): void {
    if (typeof window === 'undefined' || window.innerWidth < 1024) {
      this.closeDrawer();
    }
  }

  logout(): void {
    this.subscriptionState.reset();
    this.authService.logout();
  }
}

export const RanchLayout = RanchShellComponent;
