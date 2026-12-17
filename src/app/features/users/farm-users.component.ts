import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FarmUser, FarmUserRole } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CorralApiService } from '../../core/services/corral-api.service';

@Component({
  selector: 'app-farm-users',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold">Equipo, Vaqueros y Usuarios</h1>
          <p class="text-sm text-solar-muted">
            Crea perfiles de acceso para tus empleados (vaqueros, administradores, veterinarios) para que ingresen a la app y se monitoree su actividad diaria.
          </p>
        </div>
        @if (canManageUsers()) {
          <button type="button" (click)="showForm.set(!showForm())" class="ranch-btn-primary">
            {{ showForm() ? 'Cerrar Formulario' : '+ Agregar Empleado' }}
          </button>
        }
      </div>

      @if (feedback(); as msg) {
        <div class="ranch-card border-ranch-primary bg-ranch-primary-light text-ranch-primary font-bold flex items-center justify-between">
          <span>{{ msg }}</span>
          <button type="button" (click)="feedback.set(null)" class="text-xs underline">Ocultar</button>
        </div>
      }
      @if (errorMsg(); as err) {
        <div class="ranch-card border-ranch-danger bg-solar-danger-soft text-ranch-danger font-bold">
          {{ err }}
        </div>
      }

      @if (showForm() && canManageUsers()) {
        <form [formGroup]="userForm" (ngSubmit)="createUser()" class="ranch-card space-y-4">
          <div class="rounded-lg bg-ranch-secondary-light border border-ranch-secondary px-4 py-3 text-sm text-ranch-ink">
            <strong class="text-ranch-secondary">Acceso a la App:</strong>
            El empleado iniciará sesión en la app móvil de corral o web con el correo y contraseña que definas aquí. Sus ordeños, rotaciones y novedades aparecerán en el <strong>Tablero Operativo</strong>.
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Nombre completo *</label>
              <input type="text" formControlName="fullName" class="ranch-input" placeholder="Ej. Mateo Ramírez" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Correo de acceso *</label>
              <input type="email" formControlName="email" class="ranch-input" placeholder="mateo@finca.com" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Teléfono</label>
              <input type="tel" formControlName="phone" class="ranch-input" placeholder="+57 300 000 0000" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Perfil / Rol *</label>
              <select formControlName="role" class="ranch-input">
                <option value="Milker">Vaquero / Ordeñador (Milker)</option>
                <option value="Manager">Administrador (Manager)</option>
                <option value="Veterinarian">Veterinario (Veterinarian)</option>
                <option value="Auditor">Auditor (Auditor)</option>
                <option value="Owner">Propietario (Owner)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Contraseña inicial (mín. 8) *</label>
              <input type="password" formControlName="password" class="ranch-input" placeholder="********" />
            </div>
            <div class="flex items-end">
              <button type="submit" [disabled]="userForm.invalid || saving()" class="ranch-btn-primary w-full">
                {{ saving() ? 'Creando usuario...' : 'Crear Perfil de Empleado' }}
              </button>
            </div>
          </div>
        </form>
      }

      <!-- Team Table -->
      <div class="ranch-card overflow-x-auto p-0">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b-[1.5px] border-ranch-border bg-ranch-bg text-xs uppercase text-solar-muted">
              <th class="p-3.5 font-bold">Nombre</th>
              <th class="p-3.5 font-bold">Correo / Teléfono</th>
              <th class="p-3.5 font-bold">Perfil / Rol</th>
              <th class="p-3.5 font-bold">Estado</th>
              @if (canManageUsers()) {
                <th class="p-3.5 font-bold text-right">Acciones</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (u of users(); track u.id) {
              <tr class="border-b border-ranch-border hover:bg-ranch-bg/60">
                <td class="p-3.5">
                  <div class="font-extrabold">{{ u.fullName }}</div>
                  <div class="text-xs text-solar-muted tabular-nums">Alta: {{ u.createdAt | date:'mediumDate' }}</div>
                </td>
                <td class="p-3.5 text-sm">
                  <div class="font-semibold">{{ u.email }}</div>
                  <div class="text-xs text-solar-muted tabular-nums">{{ u.phone || 'Sin teléfono' }}</div>
                </td>
                <td class="p-3.5">
                  <span class="px-2.5 py-1 rounded bg-ranch-secondary-light border border-ranch-secondary text-ranch-secondary text-xs font-extrabold">
                    {{ roleLabel(u.role) }}
                  </span>
                </td>
                <td class="p-3.5">
                  <span class="px-2.5 py-1 rounded text-xs font-bold border"
                        [class.bg-ranch-primary]="u.isActive"
                        [class.text-white]="u.isActive"
                        [class.border-ranch-primary]="u.isActive"
                        [class.bg-solar-danger-soft]="!u.isActive"
                        [class.text-ranch-danger]="!u.isActive">
                    {{ u.isActive ? 'Activo' : 'Inactivo' }}
                  </span>
                </td>
                @if (canManageUsers()) {
                  <td class="p-3.5 text-right space-x-2">
                    @if (u.id !== authService.currentUser()?.id) {
                      <button
                        type="button"
                        (click)="toggleStatus(u)"
                        class="ranch-btn-secondary min-h-[38px] px-3 py-1.5 text-xs">
                        {{ u.isActive ? 'Desactivar' : 'Reactivar' }}
                      </button>
                    } @else {
                      <span class="text-xs text-solar-muted font-semibold">Sesión actual</span>
                    }
                  </td>
                }
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="p-6 text-center text-solar-muted">No hay empleados registrados en la finca todavía.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class FarmUsersComponent implements OnInit {
  private readonly api = inject(CorralApiService);
  private readonly fb = inject(FormBuilder);
  readonly authService = inject(AuthService);

  readonly users = signal<FarmUser[]>([]);
  readonly showForm = signal(false);
  readonly saving = signal(false);
  readonly feedback = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);

  readonly userForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    role: ['Milker' as FarmUserRole, Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  canManageUsers(): boolean {
    const role = this.authService.currentUser()?.role;
    return role === 'Owner' || role === 'Manager';
  }

  loadUsers(): void {
    this.api.listUsers().subscribe({
      next: (list) => this.users.set(list),
      error: (err) => this.errorMsg.set(err?.error?.title || 'No se pudo cargar el equipo de la finca.')
    });
  }

  createUser(): void {
    if (this.userForm.invalid) return;
    this.saving.set(true);
    this.errorMsg.set(null);
    const raw = this.userForm.getRawValue();
    this.api.createUser({
      fullName: raw.fullName,
      email: raw.email,
      phone: raw.phone || null,
      password: raw.password,
      role: raw.role
    }).subscribe({
      next: (created) => {
        this.saving.set(false);
        this.showForm.set(false);
        this.userForm.reset({ fullName: '', email: '', phone: '', role: 'Milker', password: '' });
        this.feedback.set(`Perfil de ${created.fullName} (${this.roleLabel(created.role)}) creado. Ya puede iniciar sesión en la app.`);
        this.loadUsers();
      },
      error: (err) => {
        this.saving.set(false);
        const body = err?.error;
        if (Array.isArray(body)) {
          this.errorMsg.set(body.map((e: { errorMessage?: string }) => e.errorMessage).filter(Boolean).join(' · '));
        } else {
          this.errorMsg.set(body?.title || body?.message || 'No se pudo crear el usuario.');
        }
      }
    });
  }

  toggleStatus(user: FarmUser): void {
    this.errorMsg.set(null);
    this.api.updateUserStatus(user.id, !user.isActive).subscribe({
      next: (updated) => {
        this.feedback.set(`${updated.fullName} ahora está ${updated.isActive ? 'Activo' : 'Inactivo'}.`);
        this.loadUsers();
      },
      error: (err) => this.errorMsg.set(err?.error?.title || 'No se pudo actualizar el estado.')
    });
  }

  roleLabel(role: string): string {
    switch (role) {
      case 'Owner': return 'Propietario';
      case 'Manager': return 'Administrador';
      case 'Milker': return 'Vaquero / Ordeñador';
      case 'Veterinarian': return 'Veterinario';
      case 'Auditor': return 'Auditor';
      default: return role;
    }
  }
}
