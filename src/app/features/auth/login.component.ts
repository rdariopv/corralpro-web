import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-solar-bg flex items-center justify-center p-4">
      <div class="w-full max-w-md ranch-card space-y-6">
        <div class="space-y-1">
          <span class="inline-block px-2.5 py-1 rounded bg-solar-ranch text-white text-xs font-bold tracking-wide">
            CORRALPRO · DP SOFTWARE SOLUTIONS
          </span>
          <h1 class="text-2xl font-extrabold text-solar-ink pt-2">Ingreso al Panel de Finca</h1>
          <p class="text-sm text-solar-muted">Control lechero, pastoreo rotacional y auditoría ERP-Ready.</p>
        </div>

        @if (errorMessage(); as error) {
          <div class="rounded-lg bg-solar-danger-soft border border-solar-danger p-3 text-sm font-semibold text-solar-danger">
            {{ error }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label class="block text-sm font-bold mb-1.5" for="email">Correo electrónico</label>
            <input id="email" type="email" formControlName="email" class="ranch-input" placeholder="administrador@finca.com" />
          </div>
          <div>
            <label class="block text-sm font-bold mb-1.5" for="password">Contraseña</label>
            <input id="password" type="password" formControlName="password" class="ranch-input" placeholder="••••••••" />
          </div>
          <button type="submit" [disabled]="loading() || form.invalid" class="ranch-btn-primary w-full">
            {{ loading() ? 'Ingresando...' : 'Entrar al Rancho' }}
          </button>
        </form>

        <div class="pt-4 border-t border-solar-border text-sm text-center">
          ¿Nueva finca?
          <a routerLink="/auth/register" class="font-bold text-solar-ranch underline ml-1">
            Crear cuenta con 45 días gratis
          </a>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    this.authService.login(this.form.getRawValue()).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.title ?? 'Credenciales inválidas o API no disponible.');
      }
    });
  }
}
