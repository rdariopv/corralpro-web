import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import QRCode from 'qrcode';
import { PaymentStatusResponse, SubscriptionPayment } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CorralApiService } from '../../core/services/corral-api.service';
import { FarmBrandingService } from '../../core/services/farm-branding.service';

@Component({
  selector: 'app-billing',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="text-2xl md:text-3xl font-extrabold">Branding de Finca, Trial 45d y Pagos QR</h1>
        <p class="text-sm text-solar-muted">Personaliza el nombre/logo visible en tu operación y activa tu suscripción mediante QR.</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Dynamic Branding Card -->
        <form [formGroup]="brandingForm" (ngSubmit)="saveBranding()" class="ranch-card space-y-4">
          <h2 class="text-lg font-extrabold">Branding Dinámico</h2>
          <div>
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
          @if (brandingSaved()) {
            <p class="text-sm font-bold text-solar-ranch">Branding actualizado correctamente.</p>
          }
          <button type="submit" [disabled]="brandingForm.invalid" class="ranch-btn-primary">Guardar Branding</button>
        </form>

        <!-- Subscription & QR Card -->
        <div class="ranch-card space-y-4">
          <h2 class="text-lg font-extrabold">Estado de Suscripción y Pago QR</h2>
          @if (paymentStatus(); as status) {
            <div class="rounded-lg bg-solar-bg border border-solar-border p-3.5 flex items-center justify-between">
              <div>
                <p class="text-xs font-bold uppercase text-solar-muted">Estado actual</p>
                <p class="text-xl font-extrabold text-solar-ranch">{{ status.subscriptionStatus }}</p>
              </div>
              <div class="text-right tabular-nums">
                <p class="text-xs font-bold uppercase text-solar-muted">Trial restante</p>
                <p class="text-xl font-extrabold">{{ status.trialDaysRemaining }} días</p>
              </div>
            </div>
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
  private readonly fb = inject(FormBuilder);

  readonly paymentStatus = signal<PaymentStatusResponse | null>(null);
  readonly activeIntent = signal<SubscriptionPayment | null>(null);
  readonly qrDataUrl = signal<string | null>(null);
  readonly brandingSaved = signal(false);

  receiptUrl = '';

  readonly brandingForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    nickname: ['', Validators.required],
    logoUrl: ['']
  });

  ngOnInit(): void {
    const farm = this.brandingService.branding();
    if (farm) {
      this.brandingForm.patchValue({
        name: farm.name,
        nickname: farm.nickname,
        logoUrl: farm.logoUrl ?? ''
      });
    }
    this.loadStatus();
  }

  loadStatus(): void {
    this.api.getPaymentStatus().subscribe({ next: (res) => this.paymentStatus.set(res) });
  }

  saveBranding(): void {
    if (this.brandingForm.invalid) return;
    const raw = this.brandingForm.getRawValue();
    this.auth.updateFarmBranding({
      name: raw.name,
      nickname: raw.nickname,
      logoUrl: raw.logoUrl || null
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
