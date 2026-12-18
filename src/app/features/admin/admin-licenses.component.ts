import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminFarmSummary } from '../../core/models/api.models';
import { CorralApiService } from '../../core/services/corral-api.service';

@Component({
  selector: 'app-admin-licenses',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-ranch-bg text-ranch-ink p-4 md:p-8">
      <div class="max-w-6xl mx-auto space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span class="px-2.5 py-1 rounded bg-ranch-secondary text-white text-xs font-extrabold uppercase">
              Panel SuperAdmin · Licencias
            </span>
            <h1 class="text-2xl md:text-3xl font-extrabold mt-2">Activación de Licencias por WhatsApp</h1>
            <p class="text-sm text-solar-muted">Consulta fincas registradas y confirma pagos para habilitarlas al instante.</p>
          </div>
          <a routerLink="/dashboard" class="ranch-btn-secondary">Volver al Panel</a>
        </div>

        <!-- Admin Key Form -->
        <div class="ranch-card flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
          <div class="flex-1">
            <label class="block text-xs font-bold uppercase mb-1">X-Admin-Key (SuperAdminApiKey)</label>
            <input type="password" [(ngModel)]="adminKey" class="ranch-input" placeholder="Ingresa la clave administrativa..." />
          </div>
          <button type="button" (click)="loadFarms()" [disabled]="!adminKey.trim() || loading()" class="ranch-btn-primary">
            {{ loading() ? 'Cargando fincas...' : 'Cargar Fincas' }}
          </button>
        </div>

        @if (feedback(); as msg) {
          <div class="ranch-card border-ranch-primary bg-ranch-primary-light text-ranch-primary font-bold">
            {{ msg }}
          </div>
        }
        @if (errorMsg(); as err) {
          <div class="ranch-card border-ranch-danger bg-solar-danger-soft text-ranch-danger font-bold">
            {{ err }}
          </div>
        }

        @if (selectedFarm(); as farm) {
          <form [formGroup]="confirmForm" (ngSubmit)="confirmPayment()" class="ranch-card border-2 border-ranch-primary space-y-4">
            <div class="flex items-center justify-between border-b border-ranch-border pb-2">
              <div>
                <h2 class="text-lg font-extrabold">Confirmar Pago: {{ farm.name }}</h2>
                <p class="text-xs text-solar-muted tabular-nums">ID: {{ farm.id }} · País: {{ farm.countryCode }}</p>
              </div>
              <button type="button" (click)="selectedFarm.set(null)" class="text-xs font-bold text-solar-muted">Cancelar</button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Monto (BOB)</label>
                <input type="number" step="0.01" formControlName="amountBob" class="ranch-input tabular-nums" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Meses</label>
                <select formControlName="months" class="ranch-input">
                  <option [ngValue]="1">1 mes</option>
                  <option [ngValue]="3">3 meses</option>
                  <option [ngValue]="6">6 meses</option>
                  <option [ngValue]="12">12 meses</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Método</label>
                <select formControlName="paymentMethod" class="ranch-input">
                  <option value="WHATSAPP_QR">WHATSAPP_QR</option>
                  <option value="TRANSFER">TRANSFER</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Ref. QR / Comprobante</label>
                <input type="text" formControlName="qrCodeRef" class="ranch-input" placeholder="QR-2026-001" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Plan</label>
                <select formControlName="planType" class="ranch-input">
                  <option value="PRO">PRO</option>
                  <option value="FREE">FREE</option>
                </select>
              </div>
              <div class="sm:col-span-2 lg:col-span-5">
                <label class="block text-xs font-bold uppercase mb-1">Notas</label>
                <input type="text" formControlName="notes" class="ranch-input" placeholder="Confirmado vía WhatsApp" />
              </div>
            </div>

            <div class="flex justify-end">
              <button type="submit" [disabled]="confirmForm.invalid || saving()" class="ranch-btn-primary">
                {{ saving() ? 'Activando...' : 'Registrar Pago y Activar' }}
              </button>
            </div>
          </form>
        }

        <div class="ranch-card overflow-x-auto p-0">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b-[1.5px] border-ranch-border bg-ranch-bg text-xs uppercase text-solar-muted">
                <th class="p-3.5 font-bold">Finca / País</th>
                <th class="p-3.5 font-bold">Estado</th>
                <th class="p-3.5 font-bold">Plan</th>
                <th class="p-3.5 font-bold">Vigencia</th>
                <th class="p-3.5 font-bold text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              @for (f of farms(); track f.id) {
                <tr class="border-b border-ranch-border hover:bg-ranch-bg/60">
                  <td class="p-3.5">
                    <div class="font-extrabold">{{ f.name }}</div>
                    <div class="text-xs text-solar-muted">{{ f.nickname }} · {{ f.countryCode }} · {{ f.phone || 'Sin teléfono' }}</div>
                  </td>
                  <td class="p-3.5">
                    <span class="px-2.5 py-1 rounded text-xs font-extrabold border"
                          [class.bg-ranch-primary]="f.isVerified"
                          [class.text-white]="f.isVerified"
                          [class.bg-solar-danger-soft]="f.isLocked"
                          [class.text-ranch-danger]="f.isLocked"
                          [class.bg-ranch-secondary-light]="!f.isVerified && !f.isLocked"
                          [class.text-ranch-secondary]="!f.isVerified && !f.isLocked">
                      {{ f.isVerified ? 'VERIFICADA' : f.planStatus }}
                    </span>
                  </td>
                  <td class="p-3.5 text-sm font-bold">{{ f.planType }}</td>
                  <td class="p-3.5 text-xs tabular-nums text-solar-muted">
                    {{ f.subscriptionEndDate ? (f.subscriptionEndDate | date:'mediumDate') : '—' }}
                  </td>
                  <td class="p-3.5 text-right">
                    <button type="button" (click)="selectFarm(f)" class="ranch-btn-leather min-h-[38px] px-3 py-1.5 text-xs">
                      Registrar Pago y Activar
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5" class="p-6 text-center text-solar-muted">Ingresa tu X-Admin-Key y pulsa Cargar Fincas.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class AdminLicensesComponent {
  private readonly api = inject(CorralApiService);
  private readonly fb = inject(FormBuilder);

  adminKey = '';
  readonly farms = signal<AdminFarmSummary[]>([]);
  readonly selectedFarm = signal<AdminFarmSummary | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly feedback = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);

  readonly confirmForm = this.fb.nonNullable.group({
    amountBob: [100, [Validators.required, Validators.min(1)]],
    months: [1, [Validators.required, Validators.min(1)]],
    paymentMethod: ['WHATSAPP_QR', Validators.required],
    qrCodeRef: [''],
    planType: ['PRO', Validators.required],
    notes: ['']
  });

  loadFarms(): void {
    if (!this.adminKey.trim()) return;
    this.loading.set(true);
    this.errorMsg.set(null);
    this.api.adminListFarms(this.adminKey.trim()).subscribe({
      next: (list) => {
        this.loading.set(false);
        this.farms.set(list);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.status === 401 ? 'X-Admin-Key inválida.' : 'No se pudieron cargar las fincas.');
      }
    });
  }

  selectFarm(farm: AdminFarmSummary): void {
    this.selectedFarm.set(farm);
    this.feedback.set(null);
    this.errorMsg.set(null);
  }

  confirmPayment(): void {
    const farm = this.selectedFarm();
    if (!farm || this.confirmForm.invalid || !this.adminKey.trim()) return;

    this.saving.set(true);
    this.errorMsg.set(null);
    const raw = this.confirmForm.getRawValue();
    this.api.adminConfirmPayment(this.adminKey.trim(), {
      farmId: farm.id,
      amountBob: Number(raw.amountBob),
      months: Number(raw.months),
      paymentMethod: raw.paymentMethod,
      qrCodeRef: raw.qrCodeRef || null,
      notes: raw.notes || null,
      planType: raw.planType
    }).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.selectedFarm.set(null);
        this.feedback.set(`Finca "${res.farm.name}" activada (${res.farm.planType}) hasta ${res.farm.subscriptionEndDate ?? ''}.`);
        this.loadFarms();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.title || 'No se pudo confirmar el pago.');
      }
    });
  }
}
