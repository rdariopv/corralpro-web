import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  AuthUser,
  FarmBranding,
  LoginPayload,
  RegisterFarmPayload
} from '../models/api.models';
import { FarmBrandingService } from './farm-branding.service';

const TOKEN_KEY = 'corralpro_access_token';
const USER_KEY = 'corralpro_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly brandingService = inject(FarmBrandingService);

  private readonly tokenSignal = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly userSignal = signal<AuthUser | null>(this.loadUser());

  readonly isAuthenticated = computed(() => Boolean(this.tokenSignal()));
  readonly currentUser = this.userSignal.asReadonly();

  getToken(): string | null {
    return this.tokenSignal();
  }

  registerFarm(payload: RegisterFarmPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiBaseUrl}/auth/register-farm`, payload)
      .pipe(tap((res) => this.persistSession(res)));
  }

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${environment.apiBaseUrl}/auth/login`, payload)
      .pipe(tap((res) => this.persistSession(res)));
  }

  updateFarmBranding(payload: { name: string; nickname: string; logoUrl: string | null }): Observable<FarmBranding> {
    return this.http
      .put<FarmBranding>(`${environment.apiBaseUrl}/farm/branding`, payload)
      .pipe(tap((farm) => this.brandingService.setBranding(farm)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    this.brandingService.setBranding(null);
    void this.router.navigate(['/auth/login']);
  }

  private persistSession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    this.tokenSignal.set(res.accessToken);
    this.userSignal.set(res.user);
    this.brandingService.setBranding(res.farm);
  }

  private loadUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  }
}
