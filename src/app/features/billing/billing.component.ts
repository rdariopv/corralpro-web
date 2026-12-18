import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { LATAM_COUNTRIES_FALLBACK } from '../../core/data/latam-countries.fallback';
import { LatamCountry, PaymentStatusResponse, SubscriptionPayment } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CorralApiService } from '../../core/services/corral-api.service';
import { FarmBrandingService } from '../../core/services/farm-branding.service';
import { SubscriptionStateService } from '../../core/services/subscription-state.service';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold">Configuración de Finca y Licencia</h1>
          <p class="text-sm text-solar-muted">Personaliza branding, país LATAM, zona horaria, geocerca del corral, roles y activación de licencia.</p>
        </div>
        <a routerLink="/roles" class="ranch-btn-leather">Roles y Permisos</a>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Dynamic Branding & Geo Card -->
        <form [formGroup]="brandingForm" (ngSubmit)="saveBranding()" class="ranch-card space-y-4">
          <h2 class="text-lg font-extrabold">Branding, País y Ubicación de la Finca</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold uppercase mb-1">Nombre completo</label>
              <input type="text" formControlName="name" class="ranch-input" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Apodo corto (Corral / Móvil)</label>
              <input type="text" formControlName="nickname" class="ranch-input" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">URL del Logo</label>
              <input type="url" formControlName="logoUrl" class="ranch-input" placeholder="https://..." />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">País (LATAM)</label>
              <select formControlName="countryCode" (change)="onCountryChanged()" class="ranch-input">
                @for (c of countries(); track c.code) {
                  <option [value]="c.code">{{ c.name }} ({{ c.phoneDialCode }})</option>
                }
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Zona horaria</label>
              <select formControlName="timeZone" class="ranch-input">
                @for (tz of timeZoneOptions(); track tz) {
                  <option [value]="tz">{{ tz }}</option>
                }
              </select>
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-bold uppercase mb-1">Teléfono de contacto</label>
              <div class="flex items-stretch">
                <span class="inline-flex items-center px-3 rounded-l-lg bg-ranch-secondary-light border-[1.5px] border-r-0 border-ranch-border font-extrabold text-sm text-ranch-secondary tabular-nums">
                  {{ selectedCountry().phoneDialCode }}
                </span>
                <input
                  type="tel"
                  formControlName="phone"
                  class="ranch-input rounded-l-none tabular-nums"
                  [placeholder]="'Ej. ' + selectedCountry().phonePlaceholder" />
              </div>
            </div>
          </div>

          <div class="rounded-lg border border-ranch-border bg-ranch-bg p-3 space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-extrabold uppercase text-ranch-secondary">Geocerca del Corral</span>
              <button type="button" (click)="useCurrentLocation()" class="ranch-btn-secondary min-h-[36px] px-3 text-xs">
                {{ gpsStatus() || 'Usar mi ubicación actual' }}
              </button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label class="block text-[11px] font-bold uppercase mb-1">Latitud</label>
                <input type="number" step="0.000001" formControlName="corralLat" class="ranch-input tabular-nums" />
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase mb-1">Longitud</label>
                <input type="number" step="0.000001" formControlName="corralLng" class="ranch-input tabular-nums" />
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase mb-1">Radio (m)</label>
                <input type="number" min="50" formControlName="allowedRadiusMeters" class="ranch-input tabular-nums" />
              </div>
            </div>
          </div>

          @if (brandingSaved()) {
            <p class="text-sm font-bold text-ranch-primary">Configuración de finca actualizada correctamente.</p>
          }
          <button type="submit" [disabled]="brandingForm.invalid" class="ranch-btn-primary">Guardar Configuración</button>
        </form>

        <!-- Subscription & Activation Card -->
        <div class="ranch-card space-y-4">
          <h2 class="text-lg font-extrabold">Estado de Licencia y Activación</h2>
          @if (subscriptionState.status(); as sub) {
            <div class="rounded-lg bg-ranch-bg border border-ranch-border p-3.5 flex items-center justify-between">
              <div>
                <p class="text-xs font-bold uppercase text-solar-muted">Estado actual</p>
                <p class="text-xl font-extrabold" [class.text-ranch-primary]="sub.isVerified" [class.text-ranch-danger]="sub.isLocked">
                  {{ sub.isVerified ? 'Licencia Verificada' : (sub.isLocked ? 'Requiere Activación' : 'Operación Activa') }}
                </p>
              </div>
              <div class="text-right tabular-nums">
                <p class="text-xs font-bold uppercase text-solar-muted">Plan</p>
                <p class="text-xl font-extrabold">{{ sub.planType }}</p>
              </div>
            </div>
            @if (sub.verifiedUntil) {
              <p class="text-xs font-semibold text-ranch-primary tabular-nums">
                Vigencia verificada hasta: {{ sub.verifiedUntil | date:'mediumDate' }}
              </p>
            }
            <a [href]="sub.whatsappUrl" target="_blank" rel="noopener" class="ranch-btn-primary w-full text-center">
              Solicitar Activación / Renovación por WhatsApp
            </a>
          }

          <div class="flex flex-wrap gap-3">
            <button type="button" (click)="generateQr('MONTHLY_PRO')" class="ranch-btn-primary flex-1">
              Generar QR Mensual
            </button>
            <button type="button" (click)="generateQr('ANNUAL_PRO')" class="ranch-btn-secondary flex-1">
              Generar QR Anual
            </button>
          </div>

          @if (activeIntent(); as intent) {
            <div class="rounded-xl border-[1.5px] border-solar-ranch bg-solar-bg p-4 flex flex-col items-center gap-3 text-center">
              @if (qrDataUrl(); as qrImg) {
                <img [src]="qrImg" alt="Código QR de pago CorralPro" class="w-48 h-48 bg-white p-2 rounded-lg border border-solar-border" />
              }
              <div class="text-sm">
                <p class="font-extrabold tabular-nums">Referencia: {{ intent.referenceCode }}</p>
                <p class="font-bold text-solar-ranch tabular-nums">{{ intent.amount | number:'1.0-2' }} {{ intent.currencyCode }} · {{ intent.planCode }}</p>
              </div>
              <div class="w-full flex flex-col sm:flex-row gap-2">
                <input type="url" [(ngModel)]="receiptUrl" placeholder="URL comprobante de pago..." class="ranch-input flex-1" />
                <button type="button" (click)="submitReceipt(intent.id)" class="ranch-btn-secondary">Enviar Comprobante</button>
              </div>
              <button type="button" (click)="approveDevPayment(intent.id)" class="text-xs font-bold text-solar-muted underline">
                Simular aprobación de pago (entorno dev)
              </button>
            </div>
          }
        </div>
      </div>

      <!-- History -->
      @if (paymentStatus(); as status) {
        <div class="ranch-card overflow-x-auto p-0">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b-[1.5px] border-solar-border bg-solar-bg text-xs uppercase text-solar-muted">
                <th class="p-3.5 font-bold">Referencia</th>
                <th class="p-3.5 font-bold">Plan</th>
                <th class="p-3.5 font-bold">Monto</th>
                <th class="p-3.5 font-bold">Estado</th>
                <th class="p-3.5 font-bold">Fecha</th>
              </tr>
            </thead>
            <tbody>
              @for (p of status.payments; track p.id) {
                <tr class="border-b border-solar-border">
                  <td class="p-3.5 font-bold tabular-nums">{{ p.referenceCode }}</td>
                  <td class="p-3.5 text-sm">{{ p.planCode }}</td>
                  <td class="p-3.5 font-bold tabular-nums">{{ p.amount | number:'1.0-2' }} {{ p.currencyCode }}</td>
                  <td class="p-3.5 text-sm font-bold">{{ p.status }}</td>
                  <td class="p-3.5 text-xs text-solar-muted tabular-nums">{{ p.createdAt | date:'short' }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="p-5 text-center text-solar-muted">Sin intentos de pago registrados.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `
})
export class BillingComponent implements OnInit {
  private readonly api = inject(CorralApiService);
  private readonly auth = inject(AuthService);
  private readonly brandingService = inject(FarmBrandingService);
  readonly subscriptionState = inject(SubscriptionStateService);
  private readonly fb = inject(FormBuilder);

  readonly paymentStatus = signal<PaymentStatusResponse | null>(null);
  readonly activeIntent = signal<SubscriptionPayment | null>(null);
  readonly qrDataUrl = signal<string | null>(null);
  readonly brandingSaved = signal(false);
  readonly countries = signal<LatamCountry[]>(LATAM_COUNTRIES_FALLBACK);
  readonly selectedCountryCode = signal('BO');
  readonly gpsStatus = signal<string | null>(null);

  readonly selectedCountry = computed(() =>
    this.countries().find((c) => c.code === this.selectedCountryCode()) ?? this.countries()[0]
  );

  readonly timeZoneOptions = computed(() => {
    const unique = new Set(this.countries().map((c) => c.defaultTimeZone));
    const currentTz = this.brandingForm?.controls.timeZone.value;
    if (currentTz) unique.add(currentTz);
    return Array.from(unique);
  });

  receiptUrl = '';

  readonly brandingForm = this.fb.group({
    name: ['', Validators.required],
    nickname: ['', Validators.required],
    logoUrl: [''],
    countryCode: ['BO', Validators.required],
    timeZone: ['America/La_Paz', Validators.required],
    phone: [''],
    corralLat: [null as number | null],
    corralLng: [null as number | null],
    allowedRadiusMeters: [500, [Validators.required, Validators.min(50)]]
  });

  ngOnInit(): void {
    this.api.getLatamCountries().subscribe({
      next: (list) => {
        if (list.length > 0) this.countries.set(list);
      }
    });

    const farm = this.brandingService.branding();
    if (farm) {
      const code = farm.countryCode || 'BO';
      this.selectedCountryCode.set(code);
      this.brandingForm.patchValue({
        name: farm.name,
        nickname: farm.nickname,
        logoUrl: farm.logoUrl ?? '',
        countryCode: code,
        timeZone: farm.timeZone || 'America/La_Paz',
        phone: farm.phone ?? '',
        corralLat: farm.corralLat ?? null,
        corralLng: farm.corralLng ?? null,
        allowedRadiusMeters: farm.allowedRadiusMeters || 500
      });
    }
    this.loadStatus();
    this.subscriptionState.refreshStatus();
  }

  onCountryChanged(): void {
    const code = this.brandingForm.controls.countryCode.value || 'BO';
    this.selectedCountryCode.set(code);
    const match = this.countries().find((c) => c.code === code);
    if (match) {
      this.brandingForm.patchValue({ timeZone: match.defaultTimeZone });
    }
  }

  useCurrentLocation(): void {
    if (!navigator.geolocation) {
      this.gpsStatus.set('GPS no disponible');
      return;
    }
    this.gpsStatus.set('Obteniendo GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.brandingForm.patchValue({
          corralLat: Number(pos.coords.latitude.toFixed(6)),
          corralLng: Number(pos.coords.longitude.toFixed(6))
        });
        this.gpsStatus.set(`Listo (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
      },
      () => this.gpsStatus.set('No se pudo leer GPS'),
      { timeout: 5000 }
    );
  }

  loadStatus(): void {
    this.api.getPaymentStatus().subscribe({ next: (res) => this.paymentStatus.set(res) });
  }

  saveBranding(): void {
    if (this.brandingForm.invalid) return;
    const raw = this.brandingForm.getRawValue();
    const rawPhone = (raw.phone ?? '').trim();
    const formattedPhone = rawPhone
      ? (rawPhone.startsWith('+') ? rawPhone : `${this.selectedCountry().phoneDialCode}${rawPhone}`)
      : null;

    this.auth.updateFarmBranding({
      name: raw.name ?? '',
      nickname: raw.nickname ?? '',
      logoUrl: raw.logoUrl || null,
      countryCode: raw.countryCode ?? 'BO',
      timeZone: raw.timeZone ?? 'America/La_Paz',
      phone: formattedPhone,
      corralLat: raw.corralLat,
      corralLng: raw.corralLng,
      allowedRadiusMeters: Number(raw.allowedRadiusMeters ?? 500)
    }).subscribe({
      next: () => this.brandingSaved.set(true)
    });
  }

  generateQr(planCode: 'MONTHLY_PRO' | 'ANNUAL_PRO'): void {
    this.api.createQrIntent(planCode).subscribe({
      next: async (intent) => {
        this.activeIntent.set(intent);
        const dataUrl = await QRCode.toDataURL(intent.qrPayload, { width: 220, margin: 1 });
        this.qrDataUrl.set(dataUrl);
        this.loadStatus();
      }
    });
  }

  submitReceipt(paymentId: string): void {
    if (!this.receiptUrl.trim()) return;
    this.api.uploadPaymentReceipt(paymentId, this.receiptUrl.trim()).subscribe({
      next: () => {
        this.receiptUrl = '';
        this.loadStatus();
      }
    });
  }

  approveDevPayment(paymentId: string): void {
    this.api.approvePayment(paymentId).subscribe({
      next: () => this.loadStatus()
    });
  }
}
