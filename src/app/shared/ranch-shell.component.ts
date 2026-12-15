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
    <div class="min-h-screen bg-solar-bg text-solar-ink flex flex-col lg:flex-row">
      <!-- Mobile / Tablet Top Header -->
      <header class="lg:hidden bg-solar-surface border-b-[1.5px] border-solar-border px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div class="flex items-center gap-3">
          @if (brandingService.logoUrl(); as logo) {
            <img [src]="logo" alt="Logo finca" class="w-9 h-9 rounded-lg object-cover border border-solar-border" />
          } @else {
            <div class="w-9 h-9 rounded-lg bg-solar-ranch text-white font-bold flex items-center justify-center text-sm">CP</div>
          }
          <div>
            <p class="font-bold text-base leading-tight">{{ brandingService.displayName() }}</p>
            <p class="text-xs text-solar-muted">CorralPro</p>
          </div>
        </div>
        <button
          type="button"
          (click)="mobileMenuOpen.set(!mobileMenuOpen())"
          class="ranch-btn-secondary px-3 min-h-[44px]"
          aria-label="Abrir menú">
          {{ mobileMenuOpen() ? 'Cerrar' : 'Menú' }}
        </button>
      </header>

      <!-- Sidebar Navigation -->
      <aside
        [class.hidden]="!mobileMenuOpen()"
        class="lg:flex lg:w-72 lg:flex-col lg:sticky lg:top-0 lg:h-screen bg-solar-surface border-b-[1.5px] lg:border-b-0 lg:border-r-[1.5px] border-solar-border p-4 justify-between z-20">
        <div class="space-y-6">
          <div class="hidden lg:flex items-center gap-3 pb-4 border-b border-solar-border">
            @if (brandingService.logoUrl(); as logo) {
              <img [src]="logo" alt="Logo finca" class="w-11 h-11 rounded-xl object-cover border border-solar-border" />
            } @else {
              <div class="w-11 h-11 rounded-xl bg-solar-ranch text-white font-extrabold flex items-center justify-center">CP</div>
            }
            <div class="min-w-0">
              <p class="font-extrabold text-lg truncate">{{ brandingService.displayName() }}</p>
              <p class="text-xs text-solar-muted truncate">{{ brandingService.branding()?.name || 'Panel de Finca' }}</p>
            </div>
          </div>

          @if (brandingService.branding(); as farm) {
            @if (farm.subscriptionStatus === 'Trial') {
              <a routerLink="/billing" (click)="mobileMenuOpen.set(false)"
                 class="block rounded-lg bg-solar-amber-soft border border-solar-amber px-3.5 py-2.5 text-sm">
                <span class="font-bold text-solar-amber block">Trial 45 días activo</span>
                <span class="text-solar-ink tabular-nums">Quedan {{ brandingService.trialDaysRemaining() }} días · Activar QR</span>
              </a>
            } @else if (farm.subscriptionStatus === 'Expired') {
              <a routerLink="/billing" (click)="mobileMenuOpen.set(false)"
                 class="block rounded-lg bg-solar-danger-soft border border-solar-danger px-3.5 py-2.5 text-sm">
                <span class="font-bold text-solar-danger block">Suscripción vencida</span>
                <span class="text-solar-ink">Pagar por QR para habilitar registros</span>
              </a>
            }
          }

          <nav class="space-y-1.5" aria-label="Navegación principal">
            <a routerLink="/dashboard" routerLinkActive="bg-solar-ranch text-white border-solar-ranch"
               (click)="mobileMenuOpen.set(false)"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:border-solar-border transition-colors">
              Resumen Diario
            </a>
            <a routerLink="/animals" routerLinkActive="bg-solar-ranch text-white border-solar-ranch"
               (click)="mobileMenuOpen.set(false)"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:border-solar-border transition-colors">
              Hato y Kardex
            </a>
            <a routerLink="/paddocks" routerLinkActive="bg-solar-ranch text-white border-solar-ranch"
               (click)="mobileMenuOpen.set(false)"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:border-solar-border transition-colors">
              Potreros (Leaflet)
            </a>
            <a routerLink="/audits" routerLinkActive="bg-solar-ranch text-white border-solar-ranch"
               (click)="mobileMenuOpen.set(false)"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:border-solar-border transition-colors">
              Auditorías y Fotos
            </a>
            <a routerLink="/billing" routerLinkActive="bg-solar-ranch text-white border-solar-ranch"
               (click)="mobileMenuOpen.set(false)"
               class="flex items-center px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:border-solar-border transition-colors">
              Branding y Pagos QR
            </a>
          </nav>
        </div>

        <div class="pt-4 mt-6 border-t border-solar-border flex items-center justify-between gap-2">
          <div class="min-w-0">
            <p class="text-sm font-bold truncate">{{ authService.currentUser()?.fullName || 'Usuario' }}</p>
            <p class="text-xs text-solar-muted">{{ authService.currentUser()?.role || 'Owner' }}</p>
          </div>
          <button type="button" (click)="authService.logout()" class="ranch-btn-secondary px-3 min-h-[40px] text-sm">
            Salir
          </button>
        </div>
      </aside>

      <!-- Main Workspace -->
      <main class="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        <router-outlet />
      </main>
    </div>
  `
})
export class RanchShellComponent {
  readonly authService = inject(AuthService);
  readonly brandingService = inject(FarmBrandingService);
  readonly mobileMenuOpen = signal(false);
}
