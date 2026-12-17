import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppComponent } from './app.component';
import { FarmBrandingService } from './core/services/farm-branding.service';
import { RanchLayout } from './shared/ranch-shell.component';

describe('CorralPro Web Dashboard', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppComponent, RanchLayout],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
  });

  it('should create the app shell root', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should toggle and close the Android Fragment drawer in RanchLayout', () => {
    const fixture = TestBed.createComponent(RanchLayout);
    const layout = fixture.componentInstance;
    const initial = layout.drawerOpen();

    layout.toggleDrawer();
    expect(layout.drawerOpen()).toBe(!initial);

    layout.closeDrawer();
    expect(layout.drawerOpen()).toBeFalse();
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
      trialEndsAt: future,
      countryCode: 'BO',
      timeZone: 'America/La_Paz',
      phone: '+59171234567',
      corralLat: -17.7833,
      corralLng: -63.1821,
      allowedRadiusMeters: 500
    });

    expect(branding.displayName()).toBe('La Esperanza');
    expect(branding.logoUrl()).toBe('https://example.com/logo.png');
    expect(branding.trialDaysRemaining()).toBeGreaterThanOrEqual(44);
  });
});
