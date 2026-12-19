import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LATAM_COUNTRIES_FALLBACK } from '../../core/data/latam-countries.fallback';
import { LatamCountry } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CorralApiService } from '../../core/services/corral-api.service';
import { PolygonBuilderOutput, PolygonPointBuilderComponent } from '../../shared/polygon-point-builder.component';

@Component({
  selector: 'app-register-farm',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, PolygonPointBuilderComponent],
  template: `
    <div class="min-h-screen bg-ranch-bg flex items-center justify-center p-4">
      <div class="w-full max-w-4xl ranch-card space-y-5">
        <div>
          <span class="inline-block px-2.5 py-1 rounded bg-ranch-primary-light border border-ranch-primary text-ranch-primary text-xs font-bold">
            REGISTRO DE PROPIEDAD GANADERA
          </span>
          <h1 class="text-2xl font-extrabold text-ranch-ink mt-2">Registrar Nueva Finca</h1>
          <p class="text-sm text-solar-muted">Configura país LATAM, zona horaria, teléfono, ubicación del corral y branding dinámico.</p>
        </div>

        @if (errorMessage(); as error) {
          <div class="rounded-lg bg-solar-danger-soft border border-ranch-danger p-3 text-sm font-semibold text-ranch-danger">
            {{ error }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="md:col-span-2">
            <label class="block text-sm font-bold mb-1">Nombre oficial de la finca *</label>
            <input type="text" formControlName="farmName" class="ranch-input" placeholder="Hacienda La Esperanza S.A.S." />
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Apodo / Nombre corto corral *</label>
            <input type="text" formControlName="nickname" class="ranch-input" placeholder="La Esperanza" />
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Propietario / Administrador *</label>
            <input type="text" formControlName="ownerName" class="ranch-input" placeholder="Carlos Gómez" />
          </div>

          <div>
            <label class="block text-sm font-bold mb-1">País (LATAM) *</label>
            <select formControlName="countryCode" (change)="onCountryChanged()" class="ranch-input">
              @for (c of countries(); track c.code) {
                <option [value]="c.code">{{ c.name }} ({{ c.phoneDialCode }})</option>
              }
            </select>
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Zona horaria *</label>
            <select formControlName="timezone" class="ranch-input">
              @for (tz of timeZoneOptions(); track tz) {
                <option [value]="tz">{{ tz }}</option>
              }
            </select>
          </div>

          <div>
            <label class="block text-sm font-bold mb-1">Teléfono de la finca</label>
            <div class="flex items-stretch">
              <span class="inline-flex items-center px-3 rounded-l-lg bg-ranch-secondary-light border-[1.5px] border-r-0 border-ranch-border font-extrabold text-sm text-ranch-secondary tabular-nums">
                {{ selectedCountry().phoneDialCode }}
              </span>
              <input
                type="tel"
                formControlName="phoneLocal"
                class="ranch-input rounded-l-none tabular-nums"
                [placeholder]="'Ej. ' + selectedCountry().phonePlaceholder" />
            </div>
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Moneda *</label>
            <input type="text" formControlName="currencyCode" class="ranch-input uppercase" maxlength="3" />
          </div>

          <div>
            <label class="block text-sm font-bold mb-1">Correo de acceso *</label>
            <input type="email" formControlName="email" class="ranch-input" placeholder="carlos@finca.com" />
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Contraseña (mín. 8 caracteres) *</label>
            <input type="password" formControlName="password" class="ranch-input" />
          </div>

          <!-- GPS Location Section -->
          <div class="md:col-span-2 rounded-xl border border-ranch-border bg-ranch-bg p-3.5 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="text-sm font-extrabold">Ubicación del Corral / Geocerca</p>
                <p class="text-xs text-solar-muted">Permite validar registros dentro del predio y generar coordenadas relativas.</p>
              </div>
              <button type="button" (click)="useCurrentLocation()" class="ranch-btn-secondary min-h-[38px] px-3 text-xs">
                {{ gpsStatus() || 'Usar mi ubicación actual' }}
              </button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Latitud (Corral)</label>
                <input type="number" step="0.000001" formControlName="corralLat" class="ranch-input tabular-nums" placeholder="-17.783300" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Longitud (Corral)</label>
                <input type="number" step="0.000001" formControlName="corralLng" class="ranch-input tabular-nums" placeholder="-63.182100" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Radio permitido (m)</label>
                <input type="number" min="50" formControlName="allowedRadiusMeters" class="ranch-input tabular-nums" />
              </div>
            </div>

            <app-polygon-point-builder
              title="Perímetro de la Propiedad (Opcional · Arma el polígono punto por punto)"
              strokeColor="#6B4226"
              [centerLat]="form.controls.corralLat.value"
              [centerLng]="form.controls.corralLng.value"
              (polygonChange)="onPropertyPolygonChanged($event)" />
          </div>

          <div class="md:col-span-2 pt-2">
            <button type="submit" [disabled]="loading() || form.invalid" class="ranch-btn-primary w-full">
              {{ loading() ? 'Creando finca...' : 'Crear Cuenta de Finca' }}
            </button>
          </div>
        </form>

        <div class="pt-3 border-t border-ranch-border text-sm text-center">
          ¿Ya tienes finca registrada?
          <a routerLink="/auth/login" class="font-bold text-ranch-primary underline ml-1">Iniciar sesión</a>
        </div>
      </div>
    </div>
  `
})
export class RegisterFarmComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly api = inject(CorralApiService);
  private readonly router = inject(Router);

  readonly countries = signal<LatamCountry[]>(LATAM_COUNTRIES_FALLBACK);
  readonly selectedCountryCode = signal('BO');
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly gpsStatus = signal<string | null>(null);

  readonly selectedCountry = computed(() =>
    this.countries().find((c) => c.code === this.selectedCountryCode()) ?? this.countries()[0]
  );

  readonly timeZoneOptions = computed(() => {
    const unique = new Set(this.countries().map((c) => c.defaultTimeZone));
    unique.add('America/La_Paz');
    unique.add('America/Bogota');
    unique.add('America/Argentina/Buenos_Aires');
    unique.add('America/Sao_Paulo');
    unique.add('America/Mexico_City');
    return Array.from(unique);
  });

  readonly form = this.fb.group({
    farmName: ['', Validators.required],
    nickname: ['', Validators.required],
    ownerName: ['', Validators.required],
    countryCode: ['BO', Validators.required],
    timezone: ['America/La_Paz', Validators.required],
    phoneLocal: [''],
    currencyCode: ['BOB', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    corralLat: [null as number | null],
    corralLng: [null as number | null],
    allowedRadiusMeters: [500, [Validators.required, Validators.min(50)]],
    polygonGeojson: [null as string | null]
  });

  ngOnInit(): void {
    this.api.getLatamCountries().subscribe({
      next: (list) => {
        if (list.length > 0) {
          this.countries.set(list);
        }
      }
    });
  }

  onCountryChanged(): void {
    const code = this.form.controls.countryCode.value || 'BO';
    this.selectedCountryCode.set(code);
    const match = this.countries().find((c) => c.code === code);
    if (match) {
      this.form.patchValue({
        timezone: match.defaultTimeZone,
        currencyCode: match.currencyCode
      });
    }
  }

  useCurrentLocation(): void {
    if (!navigator.geolocation) {
      this.gpsStatus.set('GPS no disponible en este navegador');
      return;
    }
    this.gpsStatus.set('Capturando ubicación...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.form.patchValue({
          corralLat: Number(pos.coords.latitude.toFixed(6)),
          corralLng: Number(pos.coords.longitude.toFixed(6))
        });
        this.gpsStatus.set(`Ubicación lista (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
      },
      () => this.gpsStatus.set('Permiso de ubicación denegado'),
      { timeout: 5000 }
    );
  }

  onPropertyPolygonChanged(event: PolygonBuilderOutput): void {
    this.form.patchValue({ polygonGeojson: event.geojson });
    if (
      event.centroid &&
      this.form.controls.corralLat.value === null &&
      this.form.controls.corralLng.value === null
    ) {
      this.form.patchValue({
        corralLat: event.centroid.lat,
        corralLng: event.centroid.lng
      });
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    const raw = this.form.getRawValue();
    const localPhone = (raw.phoneLocal ?? '').trim();
    const fullPhone = localPhone
      ? (localPhone.startsWith('+') ? localPhone : `${this.selectedCountry().phoneDialCode}${localPhone}`)
      : null;

    this.authService.registerFarm({
      farmName: raw.farmName ?? '',
      nickname: raw.nickname ?? '',
      ownerName: raw.ownerName ?? '',
      email: raw.email ?? '',
      password: raw.password ?? '',
      countryCode: raw.countryCode ?? 'BO',
      currencyCode: (raw.currencyCode ?? 'BOB').toUpperCase(),
      timezone: raw.timezone ?? 'America/La_Paz',
      phone: fullPhone,
      corralLat: raw.corralLat,
      corralLng: raw.corralLng,
      allowedRadiusMeters: Number(raw.allowedRadiusMeters ?? 500),
      polygonGeojson: raw.polygonGeojson || null
    }).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        const body = err?.error;
        if (Array.isArray(body)) {
          this.errorMessage.set(body.map((e: { errorMessage?: string }) => e.errorMessage).filter(Boolean).join(' · '));
        } else {
          this.errorMessage.set(body?.title ?? 'No se pudo registrar la finca.');
        }
      }
    });
  }
}
