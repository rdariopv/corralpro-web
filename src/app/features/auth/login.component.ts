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
            <div class="relative">
              <input
                id="password"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                class="ranch-input pr-12"
                placeholder="••••••••" />
              <button
                type="button"
                (click)="showPassword.set(!showPassword())"
                [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Ver contraseña'"
                [attr.aria-pressed]="showPassword()"
                class="absolute inset-y-0 right-0 px-3.5 flex items-center justify-center text-solar-muted hover:text-ranch-primary focus:outline-none">
                @if (showPassword()) {
                  <!-- Ojo cerrado / ocultar -->
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18M10.584 10.587a2 2 0 002.828 2.829M9.363 5.365A9.466 9.466 0 0112 5c4.478 0 8.268 2.943 9.543 7a9.97 9.97 0 01-1.563 3.029m-2.14 2.14A9.455 9.455 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 012.226-3.592" />
                  </svg>
                } @else {
                  <!-- Ojo abierto / mostrar -->
                  <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                }
              </button>
            </div>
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
  readonly showPassword = signal(false);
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
