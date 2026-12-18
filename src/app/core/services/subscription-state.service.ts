import { Injectable, computed, inject, signal } from '@angular/core';
import { SubscriptionStatusInfo } from '../models/api.models';
import { CorralApiService } from './corral-api.service';

@Injectable({ providedIn: 'root' })
export class SubscriptionStateService {
  private readonly api = inject(CorralApiService);

  private readonly statusSignal = signal<SubscriptionStatusInfo | null>(null);
  readonly status = this.statusSignal.asReadonly();
  readonly isLocked = computed(() => this.statusSignal()?.isLocked ?? false);
  readonly isVerified = computed(() => this.statusSignal()?.isVerified ?? false);
  readonly whatsappUrl = computed(() => this.statusSignal()?.whatsappUrl ?? '');
  readonly lockMessage = signal<string>('Su licencia requiere activación para continuar registrando información.');
  readonly checking = signal(false);
  readonly verifiedToastVisible = signal(false);

  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  refreshStatus(): void {
    this.checking.set(true);
    const wasLocked = this.isLocked();

    this.api.getSubscriptionStatus().subscribe({
      next: (info) => {
        this.checking.set(false);
        this.statusSignal.set(info);
        if (info.isLocked) {
          this.startPolling();
        } else {
          this.stopPolling();
          if (wasLocked && info.isVerified) {
            this.showVerifiedToast();
          }
        }
      },
      error: () => {
        this.checking.set(false);
      }
    });
  }

  markLocked(whatsappUrl?: string | null, message?: string | null): void {
    const current = this.statusSignal();
    this.statusSignal.set({
      isLocked: true,
      status: 'LOCKED',
      isVerified: false,
      planType: current?.planType ?? 'FREE',
      verifiedUntil: null,
      whatsappUrl: whatsappUrl || current?.whatsappUrl || 'https://wa.me/59170000000'
    });
    if (message) {
      this.lockMessage.set(message);
    }
    this.startPolling();
  }

  reset(): void {
    this.stopPolling();
    this.statusSignal.set(null);
    this.verifiedToastVisible.set(false);
  }

  private startPolling(): void {
    if (this.pollTimer !== null) return;
    this.pollTimer = setInterval(() => {
      if (this.isLocked()) {
        this.refreshStatus();
      } else {
        this.stopPolling();
      }
    }, 15000);
  }

  stopPolling(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private showVerifiedToast(): void {
    this.verifiedToastVisible.set(true);
    if (this.toastTimer !== null) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      this.verifiedToastVisible.set(false);
      this.toastTimer = null;
    }, 6000);
  }
}
