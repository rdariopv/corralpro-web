import { Injectable, computed, signal } from '@angular/core';
import { FarmBranding } from '../models/api.models';

const BRANDING_KEY = 'corralpro_farm_branding';

@Injectable({ providedIn: 'root' })
export class FarmBrandingService {
  private readonly brandingSignal = signal<FarmBranding | null>(this.loadInitial());

  readonly branding = this.brandingSignal.asReadonly();
  readonly displayName = computed(() => {
    const farm = this.brandingSignal();
    return farm ? (farm.nickname || farm.name) : 'CorralPro';
  });
  readonly logoUrl = computed(() => this.brandingSignal()?.logoUrl ?? null);
  readonly trialDaysRemaining = computed(() => {
    const farm = this.brandingSignal();
    if (!farm?.trialEndsAt) return 0;
    const diffMs = new Date(farm.trialEndsAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  });

  setBranding(branding: FarmBranding | null): void {
    this.brandingSignal.set(branding);
    if (branding) {
      localStorage.setItem(BRANDING_KEY, JSON.stringify(branding));
    } else {
      localStorage.removeItem(BRANDING_KEY);
    }
  }

  private loadInitial(): FarmBranding | null {
    try {
      const raw = localStorage.getItem(BRANDING_KEY);
      return raw ? (JSON.parse(raw) as FarmBranding) : null;
    } catch {
      return null;
    }
  }
}
