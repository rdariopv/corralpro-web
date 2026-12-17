import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FARM_PERMISSION_ITEMS, FarmRole } from '../../core/models/api.models';
import { CorralApiService } from '../../core/services/corral-api.service';

@Component({
  selector: 'app-farm-roles',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold">Roles y Permisos de la Finca</h1>
          <p class="text-sm text-solar-muted">Configura perfiles de acceso granulares para dueños, capataces, vaqueros y veterinarios.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <a routerLink="/users" class="ranch-btn-secondary">Asignar a Usuarios</a>
          <button type="button" (click)="startCreate()" class="ranch-btn-primary">
            {{ showForm() && !editingRole() ? 'Cerrar Formulario' : '+ Nuevo Rol' }}
          </button>
        </div>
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

      @if (showForm()) {
        <form [formGroup]="roleForm" (ngSubmit)="saveRole()" class="ranch-card space-y-4">
          <div class="flex items-center justify-between pb-2 border-b border-ranch-border">
            <h2 class="text-lg font-extrabold">
              {{ editingRole() ? 'Editar Rol: ' + editingRole()!.code : 'Nuevo Rol Personalizado' }}
            </h2>
            <button type="button" (click)="cancelForm()" class="text-sm font-bold text-solar-muted">Cancelar</button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Código *</label>
              <input type="text" formControlName="code" [readonly]="!!editingRole()" class="ranch-input uppercase" placeholder="SUPERVISOR" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Nombre visible *</label>
              <input type="text" formControlName="name" class="ranch-input" placeholder="Supervisor de Potreros" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Descripción</label>
              <input type="text" formControlName="description" class="ranch-input" placeholder="Control de rotaciones y auditorías" />
            </div>
          </div>

          <div class="space-y-2">
            <p class="text-xs font-extrabold uppercase text-ranch-secondary">Permisos habilitados</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              @for (perm of permissionItems; track perm.key) {
                <label class="flex items-center gap-2.5 p-2.5 rounded-lg border border-ranch-border bg-ranch-bg cursor-pointer hover:border-ranch-primary">
                  <input
                    type="checkbox"
                    [checked]="!!permissionsState()[perm.key]"
                    (change)="togglePermission(perm.key, $any($event.target).checked)"
                    class="w-4 h-4 accent-[#2D5A27]" />
                  <span class="text-sm font-semibold">{{ perm.label }}</span>
                </label>
              }
            </div>
          </div>

          <div class="flex justify-end">
            <button type="submit" [disabled]="roleForm.invalid || saving()" class="ranch-btn-primary">
              {{ saving() ? 'Guardando...' : (editingRole() ? 'Guardar Cambios' : 'Crear Rol') }}
            </button>
          </div>
        </form>
      }

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        @for (role of roles(); track role.id) {
          <div class="ranch-card space-y-3">
            <div class="flex items-start justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2 py-0.5 rounded bg-ranch-secondary-light border border-ranch-secondary text-ranch-secondary text-xs font-extrabold">
                    {{ role.code }}
                  </span>
                  @if (role.isSystemDefault) {
                    <span class="px-2 py-0.5 rounded bg-ranch-primary-light text-ranch-primary text-[11px] font-bold">
                      Base
                    </span>
                  }
                  @if (!role.isActive) {
                    <span class="px-2 py-0.5 rounded bg-solar-danger-soft text-ranch-danger text-[11px] font-bold">
                      Inactivo
                    </span>
                  }
                </div>
                <h3 class="text-lg font-extrabold mt-1">{{ role.name }}</h3>
                @if (role.description) {
                  <p class="text-xs text-solar-muted">{{ role.description }}</p>
                }
              </div>
              <div class="flex gap-2 shrink-0">
                <button type="button" (click)="startEdit(role)" class="ranch-btn-secondary min-h-[36px] px-3 text-xs">
                  Editar
                </button>
                @if (role.code !== 'OWNER') {
                  <button type="button" (click)="deleteRole(role)" class="ranch-btn-secondary min-h-[36px] px-3 text-xs text-ranch-danger border-ranch-danger">
                    Eliminar
                  </button>
                }
              </div>
            </div>

            <div class="flex flex-wrap gap-1.5 pt-2 border-t border-ranch-border">
              @for (perm of permissionItems; track perm.key) {
                @if (role.permissions[perm.key]) {
                  <span class="px-2 py-0.5 rounded bg-ranch-primary-light text-ranch-primary text-xs font-semibold">
                    ✓ {{ perm.label }}
                  </span>
                }
              }
            </div>
          </div>
        } @empty {
          <div class="ranch-card lg:col-span-2 text-center text-solar-muted">
            No se encontraron roles configurados para esta finca.
          </div>
        }
      </div>
    </div>
  `
})
export class FarmRolesComponent implements OnInit {
  private readonly api = inject(CorralApiService);
  private readonly fb = inject(FormBuilder);

  readonly permissionItems = FARM_PERMISSION_ITEMS;
  readonly roles = signal<FarmRole[]>([]);
  readonly showForm = signal(false);
  readonly editingRole = signal<FarmRole | null>(null);
  readonly saving = signal(false);
  readonly feedback = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly permissionsState = signal<Record<string, boolean>>({});

  readonly roleForm = this.fb.nonNullable.group({
    code: ['', Validators.required],
    name: ['', Validators.required],
    description: ['']
  });

  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles(): void {
    this.api.listFarmRoles().subscribe({
      next: (list) => this.roles.set(list),
      error: (err) => this.errorMsg.set(err?.error?.title || 'No se pudieron cargar los roles de la finca.')
    });
  }

  startCreate(): void {
    if (this.showForm() && !this.editingRole()) {
      this.showForm.set(false);
      return;
    }
    this.editingRole.set(null);
    this.roleForm.reset({ code: '', name: '', description: '' });
    this.permissionsState.set({});
    this.errorMsg.set(null);
    this.showForm.set(true);
  }

  startEdit(role: FarmRole): void {
    this.editingRole.set(role);
    this.roleForm.patchValue({
      code: role.code,
      name: role.name,
      description: role.description ?? ''
    });
    this.permissionsState.set({ ...role.permissions });
    this.errorMsg.set(null);
    this.showForm.set(true);
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.editingRole.set(null);
  }

  togglePermission(key: string, checked: boolean): void {
    this.permissionsState.update((curr) => ({ ...curr, [key]: checked }));
  }

  saveRole(): void {
    if (this.roleForm.invalid) return;
    this.saving.set(true);
    this.errorMsg.set(null);
    const raw = this.roleForm.getRawValue();
    const editing = this.editingRole();

    if (editing) {
      this.api.updateFarmRole(editing.id, {
        name: raw.name,
        description: raw.description || null,
        permissions: this.permissionsState(),
        isActive: editing.isActive
      }).subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.cancelForm();
          this.feedback.set(`Rol "${updated.name}" actualizado.`);
          this.loadRoles();
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMsg.set(err?.error?.title || 'No se pudo actualizar el rol.');
        }
      });
    } else {
      this.api.createFarmRole({
        code: raw.code.trim().toUpperCase(),
        name: raw.name,
        description: raw.description || null,
        permissions: this.permissionsState()
      }).subscribe({
        next: (created) => {
          this.saving.set(false);
          this.cancelForm();
          this.feedback.set(`Rol "${created.name}" creado correctamente.`);
          this.loadRoles();
        },
        error: (err) => {
          this.saving.set(false);
          this.errorMsg.set(err?.error?.title || 'No se pudo crear el rol.');
        }
      });
    }
  }

  deleteRole(role: FarmRole): void {
    this.errorMsg.set(null);
    this.api.deleteFarmRole(role.id).subscribe({
      next: () => {
        this.feedback.set(`Rol "${role.name}" eliminado.`);
        this.loadRoles();
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.title || 'No se pudo eliminar el rol (verifica que no tenga usuarios activos).');
      }
    });
  }
}
