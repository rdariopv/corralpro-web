import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AuthService } from '../core/services/auth.service';
import { FarmBrandingService } from '../core/services/farm-branding.service';
import { SubscriptionStateService } from '../core/services/subscription-state.service';

@Component({
  selector: 'app-subscription-lock-screen',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed inset-0 z-50 bg-ranch-bg/95 backdrop-blur-sm flex items-center justify-center p-4">
      <div class="w-full max-w-lg ranch-card border-2 border-ranch-secondary space-y-5 shadow-2xl">
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-xl bg-ranch-secondary-light border border-ranch-secondary flex items-center justify-center text-ranch-secondary font-extrabold text-xl">
            !
          </div>
          <div class="min-w-0">
            <p class="text-xs font-extrabold uppercase tracking-wider text-ranch-secondary">Licencia de Finca</p>
            <h2 class="text-xl font-extrabold text-ranch-ink truncate">{{ brandingService.branding()?.name || brandingService.displayName() }}</h2>
          </div>
        </div>

        <p class="text-sm text-ranch-ink bg-ranch-secondary-light border border-ranch-border rounded-lg p-3.5 font-semibold">
          {{ subscriptionState.lockMessage() }}
        </p>

        <div class="space-y-3">
          <a
            [href]="subscriptionState.whatsappUrl()"
            target="_blank"
            rel="noopener"
            class="ranch-btn-primary w-full text-center">
            Solicitar Activación por WhatsApp
          </a>

          <button
            type="button"
            (click)="subscriptionState.refreshStatus()"
            [disabled]="subscriptionState.checking()"
            class="ranch-btn-secondary w-full">
            {{ subscriptionState.checking() ? 'Verificando licencia...' : 'Ya pagué — Verificar activación' }}
          </button>
        </div>

        <div class="flex items-center justify-between pt-2 border-t border-ranch-border text-xs text-solar-muted">
          <span>Verificación automática cada 15 s</span>
          <button type="button" (click)="logout()" class="font-bold text-ranch-secondary underline">
            Cambiar de cuenta
          </button>
        </div>
      </div>
    </div>
  `
})
export class SubscriptionLockScreenComponent {
  readonly subscriptionState = inject(SubscriptionStateService);
  readonly brandingService = inject(FarmBrandingService);
  private readonly authService = inject(AuthService);

  logout(): void {
    this.subscriptionState.reset();
    this.authService.logout();
  }
}
