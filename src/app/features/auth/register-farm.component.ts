import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register-farm',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-solar-bg flex items-center justify-center p-4">
      <div class="w-full max-w-lg ranch-card space-y-5">
        <div>
          <span class="inline-block px-2.5 py-1 rounded bg-solar-amber-soft border border-solar-amber text-solar-amber text-xs font-bold">
            INCLUYE 45 DÍAS DE PRUEBA GRATUITA
          </span>
          <h1 class="text-2xl font-extrabold text-solar-ink mt-2">Registrar Nueva Finca</h1>
          <p class="text-sm text-solar-muted">Configura el nombre corto (branding dinámico) para sala de ordeño y dashboard.</p>
        </div>

        @if (errorMessage(); as error) {
          <div class="rounded-lg bg-solar-danger-soft border border-solar-danger p-3 text-sm font-semibold text-solar-danger">
            {{ error }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="md:col-span-2">
            <label class="block text-sm font-bold mb-1">Nombre oficial de la finca</label>
            <input type="text" formControlName="farmName" class="ranch-input" placeholder="Hacienda La Esperanza S.A.S." />
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Apodo / Nombre corto corral</label>
            <input type="text" formControlName="nickname" class="ranch-input" placeholder="La Esperanza" />
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Propietario / Administrador</label>
            <input type="text" formControlName="ownerName" class="ranch-input" placeholder="Carlos Gómez" />
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Correo</label>
            <input type="email" formControlName="email" class="ranch-input" placeholder="carlos@finca.com" />
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Contraseña (mín. 8 caracteres)</label>
            <input type="password" formControlName="password" class="ranch-input" />
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Moneda</label>
            <select formControlName="currencyCode" class="ranch-input">
              <option value="COP">COP</option>
              <option value="USD">USD</option>
              <option value="BOB">BOB</option>
              <option value="MXN">MXN</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-bold mb-1">Zona horaria</label>
            <input type="text" formControlName="timezone" class="ranch-input" />
          </div>

          <div class="md:col-span-2 pt-2">
            <button type="submit" [disabled]="loading() || form.invalid" class="ranch-btn-primary w-full">
              {{ loading() ? 'Creando finca...' : 'Iniciar Trial de 45 Días' }}
            </button>
          </div>
        </form>

        <div class="pt-3 border-t border-solar-border text-sm text-center">
          ¿Ya tienes finca registrada?
          <a routerLink="/auth/login" class="font-bold text-solar-ranch underline ml-1">Iniciar sesión</a>
        </div>
      </div>
    </div>
  `
})
export class RegisterFarmComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    farmName: ['', Validators.required],
    nickname: ['', Validators.required],
    ownerName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    currencyCode: ['COP', Validators.required],
    timezone: ['America/Bogota', Validators.required]
  });

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService.registerFarm(this.form.getRawValue()).subscribe({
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
