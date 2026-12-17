import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LATAM_COUNTRIES_FALLBACK } from '../../core/data/latam-countries.fallback';
import { FarmRole, FarmUser, FarmUserRole, LatamCountry } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CorralApiService } from '../../core/services/corral-api.service';
import { FarmBrandingService } from '../../core/services/farm-branding.service';

@Component({
  selector: 'app-farm-users',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold">Equipo, Vaqueros y Usuarios</h1>
          <p class="text-sm text-solar-muted">
            Crea perfiles de acceso para tus empleados (vaqueros, administradores, veterinarios) asignándoles su rol configurable de finca.
          </p>
        </div>
        @if (canManageUsers()) {
          <div class="flex flex-wrap gap-2">
            <a routerLink="/roles" class="ranch-btn-secondary">Configurar Roles</a>
            <button type="button" (click)="showForm.set(!showForm())" class="ranch-btn-primary">
              {{ showForm() ? 'Cerrar Formulario' : '+ Agregar Empleado' }}
            </button>
          </div>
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
            <strong class="text-ranch-secondary">Acceso a la App ({{ farmCountry().name }}):</strong>
            El empleado iniciará sesión en la app móvil de corral o web con el correo y contraseña definidos aquí.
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
              <label class="block text-xs font-bold uppercase mb-1">Teléfono ({{ farmCountry().name }})</label>
              <div class="flex items-stretch">
                <span class="inline-flex items-center px-3 rounded-l-lg bg-ranch-secondary-light border-[1.5px] border-r-0 border-ranch-border font-extrabold text-sm text-ranch-secondary tabular-nums">
                  {{ farmCountry().phoneDialCode }}
                </span>
                <input
                  type="tel"
                  formControlName="phone"
                  class="ranch-input rounded-l-none tabular-nums"
                  [placeholder]="'Ej. ' + farmCountry().phonePlaceholder" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Rol de la Finca *</label>
              @if (farmRoles().length > 0) {
                <select formControlName="farmRoleId" class="ranch-input">
                  @for (r of farmRoles(); track r.id) {
                    <option [value]="r.id">{{ r.name }} ({{ r.code }})</option>
                  }
                </select>
              } @else {
                <select formControlName="role" class="ranch-input">
                  <option value="Milker">Vaquero / Ordeñador (Milker)</option>
                  <option value="Manager">Administrador (Manager)</option>
                  <option value="Veterinarian">Veterinario (Veterinarian)</option>
                  <option value="Auditor">Auditor (Auditor)</option>
                  <option value="Owner">Propietario (Owner)</option>
                </select>
              }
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
              <th class="p-3.5 font-bold">Rol en Finca</th>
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
                    {{ u.farmRoleName || roleLabel(u.role) }}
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
  private readonly brandingService = inject(FarmBrandingService);
  readonly authService = inject(AuthService);

  readonly users = signal<FarmUser[]>([]);
  readonly farmRoles = signal<FarmRole[]>([]);
  readonly countries = signal<LatamCountry[]>(LATAM_COUNTRIES_FALLBACK);
  readonly showForm = signal(false);
  readonly saving = signal(false);
  readonly feedback = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);

  readonly farmCountry = computed(() => {
    const code = this.brandingService.branding()?.countryCode || 'BO';
    return this.countries().find((c) => c.code === code) ?? this.countries()[0];
  });

  readonly userForm = this.fb.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    role: ['Milker' as FarmUserRole, Validators.required],
    farmRoleId: [''],
    password: ['', [Validators.required, Validators.minLength(8)]]
  });

  ngOnInit(): void {
    this.api.getLatamCountries().subscribe({
      next: (list) => {
        if (list.length > 0) this.countries.set(list);
      }
    });
    this.api.listFarmRoles().subscribe({
      next: (roles) => {
        const active = roles.filter((r) => r.isActive);
        this.farmRoles.set(active);
        const defaultMilker = active.find((r) => r.code === 'MILKER') ?? active[0];
        if (defaultMilker) {
          this.userForm.patchValue({ farmRoleId: defaultMilker.id });
        }
      }
    });
    this.loadUsers();
  }

  canManageUsers(): boolean {
    const perms = this.authService.currentUser()?.permissions;
    if (perms && perms['can_manage_users'] === true) return true;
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
    const rawPhone = (raw.phone ?? '').trim();
    const fullPhone = rawPhone
      ? (rawPhone.startsWith('+') ? rawPhone : `${this.farmCountry().phoneDialCode}${rawPhone}`)
      : null;

    const selectedRoleObj = this.farmRoles().find((r) => r.id === raw.farmRoleId);
    const mappedEnumRole = this.mapCodeToUserRole(selectedRoleObj?.code, raw.role ?? 'Milker');

    this.api.createUser({
      fullName: raw.fullName ?? '',
      email: raw.email ?? '',
      phone: fullPhone,
      password: raw.password ?? '',
      role: mappedEnumRole,
      farmRoleId: raw.farmRoleId || null
    }).subscribe({
      next: (created) => {
        this.saving.set(false);
        this.showForm.set(false);
        const defaultMilker = this.farmRoles().find((r) => r.code === 'MILKER') ?? this.farmRoles()[0];
        this.userForm.reset({
          fullName: '',
          email: '',
          phone: '',
          role: 'Milker',
          farmRoleId: defaultMilker?.id ?? '',
          password: ''
        });
        this.feedback.set(`Perfil de ${created.fullName} (${created.farmRoleName || this.roleLabel(created.role)}) creado. Ya puede iniciar sesión en la app.`);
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

  private mapCodeToUserRole(code?: string, fallback: FarmUserRole = 'Milker'): FarmUserRole {
    switch ((code ?? '').toUpperCase()) {
      case 'OWNER': return 'Owner';
      case 'MANAGER': return 'Manager';
      case 'MILKER': return 'Milker';
      case 'VETERINARIAN': return 'Veterinarian';
      case 'AUDITOR': return 'Auditor';
      default: return fallback;
    }
  }
}
