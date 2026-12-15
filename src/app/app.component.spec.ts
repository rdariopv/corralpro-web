import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { FarmBrandingService } from './core/services/farm-branding.service';

describe('CorralPro Web Dashboard', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent]
    }).compileComponents();
  });

  it('should create the app shell root', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should expose dynamic nickname and trial remaining days via FarmBrandingService', () => {
    const branding = TestBed.inject(FarmBrandingService);
    const future = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString();

    branding.setBranding({
      id: 'farm-1',
      name: 'Hacienda La Esperanza S.A.S.',
      nickname: 'La Esperanza',
      logoUrl: 'https://example.com/logo.png',
      subscriptionStatus: 'Trial',
      trialEndsAt: future
    });

    expect(branding.displayName()).toBe('La Esperanza');
    expect(branding.logoUrl()).toBe('https://example.com/logo.png');
    expect(branding.trialDaysRemaining()).toBeGreaterThanOrEqual(44);
  });
});
