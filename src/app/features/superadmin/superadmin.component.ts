import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  SuperAdminFarm,
  SuperAdminFarmFilter,
  SuperAdminOverview,
  SuperAdminPayment,
  SystemSettingItem
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CorralApiService } from '../../core/services/corral-api.service';

type SuperAdminView = 'overview' | 'farms' | 'payments' | 'settings';

const ADMIN_KEY_STORAGE = 'corralpro_superadmin_key';

@Component({
  selector: 'app-superadmin',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-ranch-bg text-ranch-ink flex flex-col">
      <!-- Top Bar -->
      <header class="bg-ranch-surface border-b-[1.5px] border-ranch-border px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-30">
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            (click)="toggleDrawer()"
            class="ranch-btn-secondary px-3 min-h-[44px] border-ranch-border hover:border-ranch-primary"
            [attr.aria-expanded]="drawerOpen()"
            aria-label="Alternar menú SuperAdmin">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 text-ranch-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span class="hidden sm:inline text-sm font-bold">{{ drawerOpen() ? 'Ocultar menú' : 'Menú' }}</span>
          </button>

          <div class="w-10 h-10 rounded-xl bg-ranch-secondary text-white font-extrabold flex items-center justify-center text-sm shrink-0">
            SA
          </div>

          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <p class="font-extrabold text-base md:text-lg leading-tight truncate">CorralPro · Consola SuperAdmin</p>
              @if (unlocked()) {
                <span class="px-2 py-0.5 rounded-full bg-ranch-primary-light border border-ranch-primary text-ranch-primary text-[11px] font-extrabold shrink-0">
                  Activa
                </span>
              }
            </div>
            <p class="text-xs text-solar-muted truncate">Licencias, Vencimientos, Cobranza WhatsApp y Configuración Global</p>
          </div>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          @if (unlocked()) {
            <button type="button" (click)="refreshAll()" [disabled]="loading()" class="ranch-btn-secondary min-h-[40px] px-3 text-xs">
              {{ loading() ? 'Actualizando...' : 'Actualizar' }}
            </button>
          }
          <a routerLink="/dashboard" class="ranch-btn-secondary min-h-[40px] px-3 text-xs">Ir al Panel</a>
        </div>
      </header>

      <div class="flex-1 flex relative overflow-x-clip">
        <!-- Dark Backdrop (mobile/tablet) -->
        <div
          (click)="closeDrawer()"
          [class.opacity-100]="drawerOpen()"
          [class.pointer-events-auto]="drawerOpen()"
          [class.opacity-0]="!drawerOpen()"
          [class.pointer-events-none]="!drawerOpen()"
          class="lg:hidden fixed inset-0 bg-black/45 z-40 transition-opacity duration-300 ease-android-fragment">
        </div>

        <!-- Android Fragment-style Drawer -->
        <aside
          [class.translate-x-0]="drawerOpen()"
          [class.-translate-x-full]="!drawerOpen()"
          [class.lg:w-72]="drawerOpen()"
          [class.lg:opacity-100]="drawerOpen()"
          [class.lg:border-r-[1.5px]]="drawerOpen()"
          [class.lg:w-0]="!drawerOpen()"
          [class.lg:opacity-0]="!drawerOpen()"
          [class.lg:border-r-0]="!drawerOpen()"
          class="fixed lg:sticky top-0 lg:top-[69px] left-0 h-full lg:h-[calc(100vh-69px)] w-72 max-w-[85vw] shrink-0 bg-ranch-surface border-r-[1.5px] border-ranch-border z-50 lg:z-20 shadow-2xl lg:shadow-none overflow-hidden transition-all duration-300 ease-android-fragment lg:translate-x-0">
          <div class="w-72 max-w-[85vw] h-full p-5 flex flex-col justify-between overflow-y-auto">
            <div class="space-y-5">
              <div class="flex items-center justify-between pb-3 border-b border-ranch-border lg:hidden">
                <p class="font-extrabold text-base">Consola SuperAdmin</p>
                <button type="button" (click)="closeDrawer()" class="ranch-btn-secondary min-h-[38px] px-2.5 text-xs">✕</button>
              </div>

              <nav class="space-y-1.5" aria-label="Vistas SuperAdmin">
                <button
                  type="button"
                  (click)="setView('overview')"
                  [class.bg-ranch-primary]="activeView() === 'overview'"
                  [class.text-white]="activeView() === 'overview'"
                  [class.border-ranch-primary]="activeView() === 'overview'"
                  class="w-full text-left flex items-center justify-between px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  <span>1. Resumen (KPIs)</span>
                </button>

                <button
                  type="button"
                  (click)="setView('farms')"
                  [class.bg-ranch-primary]="activeView() === 'farms'"
                  [class.text-white]="activeView() === 'farms'"
                  [class.border-ranch-primary]="activeView() === 'farms'"
                  class="w-full text-left flex items-center justify-between px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  <span>2. Licencias y Fincas</span>
                  @if (overview()?.expiringSoonCount; as expCount) {
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#FEF3C7] text-[#92400E]">
                      {{ expCount }}
                    </span>
                  }
                </button>

                <button
                  type="button"
                  (click)="setView('payments')"
                  [class.bg-ranch-primary]="activeView() === 'payments'"
                  [class.text-white]="activeView() === 'payments'"
                  [class.border-ranch-primary]="activeView() === 'payments'"
                  class="w-full text-left flex items-center justify-between px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  <span>3. Pagos</span>
                </button>

                <button
                  type="button"
                  (click)="setView('settings')"
                  [class.bg-ranch-primary]="activeView() === 'settings'"
                  [class.text-white]="activeView() === 'settings'"
                  [class.border-ranch-primary]="activeView() === 'settings'"
                  class="w-full text-left flex items-center justify-between px-3.5 py-3 rounded-lg font-semibold border border-transparent hover:bg-ranch-primary-light hover:border-ranch-border transition-colors">
                  <span>4. Configuraciones Globales</span>
                </button>
              </nav>
            </div>

            <div class="pt-4 border-t border-ranch-border space-y-2">
              @if (unlocked()) {
                <button type="button" (click)="lockSession()" class="w-full ranch-btn-secondary min-h-[42px] text-sm">
                  Bloquear Consola
                </button>
              }
              <a routerLink="/auth/login" class="w-full ranch-btn-leather min-h-[42px] text-sm">
                Ir a Login de Fincas
              </a>
            </div>
          </div>
        </aside>

        <!-- Main Content -->
        <main
          [class.scale-[0.99]]="drawerOpen() && isCompactViewport()"
          [class.translate-x-2]="drawerOpen() && isCompactViewport()"
          class="flex-1 min-w-0 p-4 md:p-6 lg:p-8 transition-transform duration-300 ease-android-fragment">
          <div class="max-w-7xl mx-auto space-y-6">
            <!-- Admin Key Bar -->
            <div class="ranch-card flex flex-col md:flex-row items-stretch md:items-end gap-3">
              <div class="flex-1">
                <label class="block text-xs font-bold uppercase mb-1">X-Admin-Key (SuperAdminApiKey)</label>
                <div class="relative">
                  <input
                    [type]="showAdminKey() ? 'text' : 'password'"
                    [(ngModel)]="adminKey"
                    (keyup.enter)="connectSuperAdmin()"
                    class="ranch-input pr-11"
                    placeholder="Ingresa la clave administrativa de plataforma..." />
                  <button
                    type="button"
                    (click)="showAdminKey.set(!showAdminKey())"
                    class="absolute inset-y-0 right-0 px-3 flex items-center text-solar-muted hover:text-ranch-ink"
                    [attr.aria-label]="showAdminKey() ? 'Ocultar clave' : 'Mostrar clave'">
                    {{ showAdminKey() ? 'Ocultar' : 'Ver' }}
                  </button>
                </div>
              </div>
              <button
                type="button"
                (click)="connectSuperAdmin()"
                [disabled]="(!adminKey.trim() && !isJwtSuperAdmin()) || loading()"
                class="ranch-btn-primary">
                {{ loading() ? 'Conectando...' : (unlocked() ? 'Recargar Consola' : 'Desbloquear SuperAdmin') }}
              </button>
            </div>

            @if (feedback(); as msg) {
              <div class="ranch-card border-ranch-primary bg-ranch-primary-light text-ranch-primary font-bold flex items-center justify-between gap-3">
                <span>{{ msg }}</span>
                <button type="button" (click)="feedback.set(null)" class="text-xs underline">Cerrar</button>
              </div>
            }
            @if (errorMsg(); as err) {
              <div class="ranch-card border-ranch-danger bg-solar-danger-soft text-ranch-danger font-bold flex items-center justify-between gap-3">
                <span>{{ err }}</span>
                <button type="button" (click)="errorMsg.set(null)" class="text-xs underline">Cerrar</button>
              </div>
            }

            @if (unlocked()) {
              <!-- VIEW 1: OVERVIEW -->
              @if (activeView() === 'overview') {
                @if (overview(); as kpi) {
                  <section class="space-y-4">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <h1 class="text-2xl font-extrabold">Resumen de Plataforma CorralPro</h1>
                      <span class="text-xs font-bold text-solar-muted">
                        Fincas registradas totales: <strong class="text-ranch-ink tabular-nums">{{ kpi.totalFarms }}</strong> · Ventana Por Vencer: {{ kpi.expiringWarningDays }} días
                      </span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
                      <button
                        type="button"
                        (click)="openFarmsWithFilter('ACTIVE')"
                        class="ranch-card text-left border-2 border-ranch-primary bg-ranch-primary-light hover:shadow-md transition-shadow">
                        <p class="text-xs font-extrabold uppercase text-ranch-primary">Licencias Pagadas (ACTIVE)</p>
                        <p class="text-3xl font-extrabold text-ranch-primary tabular-nums mt-2">{{ kpi.activeCount }}</p>
                        <p class="text-xs text-ranch-primary/80 mt-2 font-semibold">Clic para ver fincas activas →</p>
                      </button>

                      <button
                        type="button"
                        (click)="openFarmsWithFilter('EXPIRING_SOON')"
                        class="ranch-card text-left border-2 border-[#D9822B] bg-[#FEF3C7] hover:shadow-md transition-shadow">
                        <p class="text-xs font-extrabold uppercase text-[#92400E]">Por Vencerse (≤ {{ kpi.expiringWarningDays }}d)</p>
                        <p class="text-3xl font-extrabold text-[#B45309] tabular-nums mt-2">{{ kpi.expiringSoonCount }}</p>
                        <p class="text-xs text-[#92400E] mt-2 font-semibold">Recordar renovación WhatsApp →</p>
                      </button>

                      <button
                        type="button"
                        (click)="openFarmsWithFilter('LOCKED')"
                        class="ranch-card text-left border-2 border-ranch-danger bg-solar-danger-soft hover:shadow-md transition-shadow">
                        <p class="text-xs font-extrabold uppercase text-ranch-danger">Bloqueadas (LOCKED)</p>
                        <p class="text-3xl font-extrabold text-ranch-danger tabular-nums mt-2">{{ kpi.lockedCount }}</p>
                        <p class="text-xs text-ranch-danger mt-2 font-semibold">Ver cuentas suspendidas →</p>
                      </button>

                      <button
                        type="button"
                        (click)="openFarmsWithFilter('TRIAL')"
                        class="ranch-card text-left border-2 border-ranch-secondary bg-ranch-secondary-light hover:shadow-md transition-shadow">
                        <p class="text-xs font-extrabold uppercase text-ranch-secondary">En Trial Silencioso</p>
                        <p class="text-3xl font-extrabold text-ranch-secondary tabular-nums mt-2">{{ kpi.trialCount }}</p>
                        <p class="text-xs text-ranch-secondary mt-2 font-semibold">Solo visible SuperAdmin →</p>
                      </button>

                      <button
                        type="button"
                        (click)="setView('payments')"
                        class="ranch-card text-left border-2 border-ranch-border bg-ranch-surface hover:border-ranch-primary transition-colors">
                        <p class="text-xs font-extrabold uppercase text-solar-muted">Ingresos del Mes (BOB)</p>
                        <p class="text-3xl font-extrabold text-ranch-ink tabular-nums mt-2">{{ kpi.monthRevenueBob | number:'1.0-2' }}</p>
                        <p class="text-xs text-solar-muted mt-2 font-semibold">Ver historial de cobros →</p>
                      </button>
                    </div>
                  </section>
                }
              }

              <!-- VIEW 2: FARMS & LICENSES -->
              @if (activeView() === 'farms') {
                <section class="space-y-4">
                  <div class="ranch-card space-y-4">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div class="flex flex-wrap gap-2">
                        @for (chip of filterChips; track chip.value) {
                          <button
                            type="button"
                            (click)="changeFarmFilter(chip.value)"
                            [class.bg-ranch-primary]="farmFilter() === chip.value"
                            [class.text-white]="farmFilter() === chip.value"
                            [class.border-ranch-primary]="farmFilter() === chip.value"
                            [class.bg-ranch-bg]="farmFilter() !== chip.value"
                            class="px-3.5 py-2 rounded-lg text-xs font-extrabold border-[1.5px] border-ranch-border transition-colors">
                            {{ chip.label }}
                          </button>
                        }
                      </div>

                      <div class="flex items-center gap-2 min-w-[260px]">
                        <input
                          type="search"
                          [(ngModel)]="farmSearch"
                          (keyup.enter)="loadFarms()"
                          class="ranch-input min-h-[40px]"
                          placeholder="Buscar finca, dueño o país..." />
                        <button type="button" (click)="loadFarms()" class="ranch-btn-secondary min-h-[40px] px-3 text-xs">
                          Buscar
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- Modal / Card: Confirmar Pago y Activar -->
                  @if (activatingFarm(); as farm) {
                    <form [formGroup]="activateForm" (ngSubmit)="submitActivateFarm()" class="ranch-card border-2 border-ranch-primary space-y-4">
                      <div class="flex items-center justify-between border-b border-ranch-border pb-2">
                        <div>
                          <h2 class="text-lg font-extrabold">Registrar Pago y Activar: {{ farm.name }}</h2>
                          <p class="text-xs text-solar-muted tabular-nums">ID: {{ farm.id }} · Dueño: {{ farm.ownerName }} · País: {{ farm.countryCode }}</p>
                        </div>
                        <button type="button" (click)="activatingFarm.set(null)" class="text-xs font-bold text-solar-muted">Cancelar</button>
                      </div>

                      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div>
                          <label class="block text-xs font-bold uppercase mb-1">Monto (BOB)</label>
                          <input type="number" step="0.01" min="1" formControlName="amountBob" class="ranch-input tabular-nums" />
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
                            <option value="CASH">CASH</option>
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

                      <div class="flex justify-end gap-2">
                        <button type="button" (click)="activatingFarm.set(null)" class="ranch-btn-secondary">Cancelar</button>
                        <button type="submit" [disabled]="activateForm.invalid || saving()" class="ranch-btn-primary">
                          {{ saving() ? 'Activando...' : 'Registrar Pago y Activar' }}
                        </button>
                      </div>
                    </form>
                  }

                  <!-- Modal / Card: Bloquear o Extender Días -->
                  @if (statusFarm(); as farm) {
                    <form [formGroup]="statusForm" (ngSubmit)="submitStatusUpdate()" class="ranch-card border-2 border-[#D9822B] space-y-4">
                      <div class="flex items-center justify-between border-b border-ranch-border pb-2">
                        <div>
                          <h2 class="text-lg font-extrabold">Bloquear / Extender Días: {{ farm.name }}</h2>
                          <p class="text-xs text-solar-muted">Estado actual: {{ farm.planStatus }} · Días restantes: {{ farm.daysRemaining }}</p>
                        </div>
                        <button type="button" (click)="statusFarm.set(null)" class="text-xs font-bold text-solar-muted">Cancelar</button>
                      </div>

                      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label class="block text-xs font-bold uppercase mb-1">Acción</label>
                          <select formControlName="action" class="ranch-input">
                            <option value="EXTEND">Extender días de cortesía</option>
                            <option value="LOCK">Suspender / Bloquear manualmente</option>
                          </select>
                        </div>
                        @if (statusForm.controls.action.value === 'EXTEND') {
                          <div>
                            <label class="block text-xs font-bold uppercase mb-1">Días a extender</label>
                            <input type="number" min="1" max="365" formControlName="extendDays" class="ranch-input tabular-nums" />
                          </div>
                        }
                        <div>
                          <label class="block text-xs font-bold uppercase mb-1">Motivo / Nota</label>
                          <input type="text" formControlName="reason" class="ranch-input" placeholder="Ej. Cortesía por pago en proceso" />
                        </div>
                      </div>

                      <div class="flex justify-end gap-2">
                        <button type="button" (click)="statusFarm.set(null)" class="ranch-btn-secondary">Cancelar</button>
                        <button
                          type="submit"
                          [disabled]="statusForm.invalid || saving()"
                          [class.ranch-btn-danger]="statusForm.controls.action.value === 'LOCK'"
                          [class.ranch-btn-primary]="statusForm.controls.action.value === 'EXTEND'">
                          {{ saving() ? 'Aplicando...' : (statusForm.controls.action.value === 'LOCK' ? 'Confirmar Bloqueo' : 'Aplicar Extensión') }}
                        </button>
                      </div>
                    </form>
                  }

                  <!-- Farms Table -->
                  <div class="ranch-card overflow-x-auto p-0">
                    <table class="w-full text-left border-collapse">
                      <thead>
                        <tr class="border-b-[1.5px] border-ranch-border bg-ranch-bg text-xs uppercase text-solar-muted">
                          <th class="p-3.5 font-bold">Finca / Dueño</th>
                          <th class="p-3.5 font-bold">Estado / Días</th>
                          <th class="p-3.5 font-bold">Plan y Vencimiento</th>
                          <th class="p-3.5 font-bold">Último Pago</th>
                          <th class="p-3.5 font-bold">Hato / Equipo</th>
                          <th class="p-3.5 font-bold text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (f of farms(); track f.id) {
                          <tr class="border-b border-ranch-border hover:bg-ranch-bg/60">
                            <td class="p-3.5">
                              <div class="font-extrabold">{{ f.name }}</div>
                              <div class="text-xs text-solar-muted">{{ f.ownerName }} · {{ f.countryCode }} · {{ f.phone || 'Sin teléfono' }}</div>
                            </td>
                            <td class="p-3.5">
                              <div class="flex flex-col items-start gap-1">
                                <span class="px-2.5 py-0.5 rounded text-xs font-extrabold border"
                                      [class.bg-ranch-primary]="f.isVerified && !f.isExpiringSoon"
                                      [class.text-white]="f.isVerified && !f.isExpiringSoon"
                                      [class.bg-[#FEF3C7]]="f.isExpiringSoon"
                                      [class.text-[#92400E]]="f.isExpiringSoon"
                                      [class.border-[#D9822B]]="f.isExpiringSoon"
                                      [class.bg-solar-danger-soft]="f.isLocked"
                                      [class.text-ranch-danger]="f.isLocked"
                                      [class.border-ranch-danger]="f.isLocked"
                                      [class.bg-ranch-secondary-light]="!f.isVerified && !f.isLocked && !f.isExpiringSoon"
                                      [class.text-ranch-secondary]="!f.isVerified && !f.isLocked && !f.isExpiringSoon">
                                  {{ f.isExpiringSoon ? 'POR VENCER' : (f.isVerified ? 'PAGADA' : f.planStatus) }}
                                </span>
                                <span class="text-xs font-bold tabular-nums"
                                      [class.text-ranch-danger]="f.daysRemaining <= 0"
                                      [class.text-[#B45309]]="f.isExpiringSoon"
                                      [class.text-solar-muted]="!f.isExpiringSoon && f.daysRemaining > 0">
                                  {{ f.daysRemaining >= 0 ? ('Faltan ' + f.daysRemaining + ' días') : ('Venció hace ' + (-f.daysRemaining) + ' días') }}
                                </span>
                              </div>
                            </td>
                            <td class="p-3.5 text-xs">
                              <div class="font-extrabold text-sm">{{ f.planType }}</div>
                              <div class="text-solar-muted tabular-nums">
                                @if (f.subscriptionEndDate) {
                                  Vigencia: {{ f.subscriptionEndDate | date:'mediumDate' }}
                                } @else {
                                  Trial: {{ f.trialEndDate | date:'mediumDate' }}
                                }
                              </div>
                            </td>
                            <td class="p-3.5 text-xs tabular-nums">
                              @if (f.lastPaymentAmount !== null) {
                                <div class="font-bold">{{ f.lastPaymentAmount | number:'1.2-2' }} BOB</div>
                                <div class="text-solar-muted">{{ f.lastPaymentMethod }} · {{ f.lastPaymentDate | date:'shortDate' }}</div>
                              } @else {
                                <span class="text-solar-muted">Sin pagos aún</span>
                              }
                            </td>
                            <td class="p-3.5 text-xs tabular-nums">
                              <div>{{ f.animalsCount }} animales</div>
                              <div class="text-solar-muted">{{ f.usersCount }} usuarios</div>
                            </td>
                            <td class="p-3.5">
                              <div class="flex flex-wrap items-center justify-end gap-2">
                                @if (f.isExpiringSoon || f.isLocked) {
                                  <a
                                    [href]="f.renewalWhatsappUrl"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="inline-flex items-center justify-center rounded-lg px-3 min-h-[36px] text-xs font-extrabold border border-[#D9822B] bg-[#FEF3C7] text-[#92400E] hover:opacity-90">
                                    Recordar por WhatsApp
                                  </a>
                                }
                                <button
                                  type="button"
                                  (click)="openActivateModal(f)"
                                  class="ranch-btn-primary min-h-[36px] px-3 py-1.5 text-xs">
                                  {{ f.isExpiringSoon ? 'Registrar Pago y Renovar' : 'Registrar Pago y Activar' }}
                                </button>
                                <button
                                  type="button"
                                  (click)="openStatusModal(f)"
                                  class="ranch-btn-secondary min-h-[36px] px-3 py-1.5 text-xs">
                                  Bloquear / Extender días
                                </button>
                              </div>
                            </td>
                          </tr>
                        } @empty {
                          <tr>
                            <td colspan="6" class="p-8 text-center text-solar-muted">No hay fincas que coincidan con el filtro seleccionado.</td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </section>
              }

              <!-- VIEW 3: PAYMENTS HISTORY -->
              @if (activeView() === 'payments') {
                <section class="space-y-4">
                  <div class="ranch-card flex flex-col sm:flex-row flex-wrap items-stretch sm:items-end gap-3">
                    <div class="flex-1 min-w-[200px]">
                      <label class="block text-xs font-bold uppercase mb-1">Filtrar por finca</label>
                      <select [(ngModel)]="paymentFarmIdFilter" class="ranch-input">
                        <option value="">Todas las fincas</option>
                        @for (f of allFarmsForDropdown(); track f.id) {
                          <option [value]="f.id">{{ f.name }} ({{ f.countryCode }})</option>
                        }
                      </select>
                    </div>
                    <div>
                      <label class="block text-xs font-bold uppercase mb-1">Desde</label>
                      <input type="date" [(ngModel)]="paymentFromFilter" class="ranch-input" />
                    </div>
                    <div>
                      <label class="block text-xs font-bold uppercase mb-1">Hasta</label>
                      <input type="date" [(ngModel)]="paymentToFilter" class="ranch-input" />
                    </div>
                    <button type="button" (click)="loadPayments()" class="ranch-btn-primary">Aplicar Filtro</button>
                  </div>

                  <div class="ranch-card overflow-x-auto p-0">
                    <table class="w-full text-left border-collapse">
                      <thead>
                        <tr class="border-b-[1.5px] border-ranch-border bg-ranch-bg text-xs uppercase text-solar-muted">
                          <th class="p-3.5 font-bold">Fecha</th>
                          <th class="p-3.5 font-bold">Finca</th>
                          <th class="p-3.5 font-bold">Plan / Método</th>
                          <th class="p-3.5 font-bold">Referencia</th>
                          <th class="p-3.5 font-bold">Periodo</th>
                          <th class="p-3.5 font-bold">Monto</th>
                          <th class="p-3.5 font-bold">Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (p of payments(); track p.id) {
                          <tr class="border-b border-ranch-border hover:bg-ranch-bg/60">
                            <td class="p-3.5 text-xs tabular-nums">{{ (p.paidAt || p.createdAt) | date:'medium' }}</td>
                            <td class="p-3.5">
                              <div class="font-bold">{{ p.farmName }}</div>
                              <div class="text-xs text-solar-muted">{{ p.approvedBy || 'SuperAdmin' }} · {{ p.notes || '—' }}</div>
                            </td>
                            <td class="p-3.5 text-xs">
                              <span class="font-bold">{{ p.planCode }}</span> · {{ p.paymentMethod }}
                            </td>
                            <td class="p-3.5 text-xs font-mono">{{ p.referenceCode }}</td>
                            <td class="p-3.5 text-xs tabular-nums text-solar-muted">
                              @if (p.periodStart && p.periodEnd) {
                                {{ p.periodStart | date:'shortDate' }} → {{ p.periodEnd | date:'shortDate' }}
                              } @else {
                                —
                              }
                            </td>
                            <td class="p-3.5 font-extrabold tabular-nums">{{ p.amount | number:'1.2-2' }} {{ p.currencyCode }}</td>
                            <td class="p-3.5">
                              <span class="px-2 py-0.5 rounded text-xs font-extrabold bg-ranch-primary-light text-ranch-primary border border-ranch-primary">
                                {{ p.status }}
                              </span>
                            </td>
                          </tr>
                        } @empty {
                          <tr>
                            <td colspan="7" class="p-8 text-center text-solar-muted">Sin pagos registrados en el rango seleccionado.</td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                </section>
              }

              <!-- VIEW 4: GLOBAL SETTINGS -->
              @if (activeView() === 'settings') {
                <section class="ranch-card space-y-5">
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-ranch-border pb-3">
                    <div>
                      <h2 class="text-xl font-extrabold">Configuraciones Globales de Plataforma</h2>
                      <p class="text-xs text-solar-muted">
                        Se aplican en vivo a registro de fincas, alertas y bloqueo automático (caché invalidada al guardar).
                      </p>
                    </div>
                    <button type="button" (click)="saveSettings()" [disabled]="saving()" class="ranch-btn-primary">
                      {{ saving() ? 'Guardando...' : 'Guardar Configuraciones' }}
                    </button>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    @for (item of settingsDraft(); track item.key) {
                      <div class="rounded-xl border-[1.5px] border-ranch-border bg-ranch-bg p-4 space-y-2"
                           [class.md:col-span-2]="item.key === 'SUPPORT_WHATSAPP_TEMPLATE'">
                        <div class="flex items-center justify-between gap-2">
                          <label class="text-xs font-extrabold uppercase tracking-wide text-ranch-secondary">{{ item.key }}</label>
                          <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-ranch-surface border border-ranch-border text-solar-muted">
                            {{ item.valueType }}
                          </span>
                        </div>
                        <p class="text-xs text-solar-muted">{{ item.description }}</p>

                        @if (item.valueType === 'BOOL') {
                          <label class="inline-flex items-center gap-2.5 pt-1 cursor-pointer">
                            <input
                              type="checkbox"
                              [checked]="item.value === 'true'"
                              (change)="updateSettingDraft(item.key, $any($event.target).checked ? 'true' : 'false')"
                              class="w-5 h-5 accent-ranch-primary" />
                            <span class="text-sm font-bold">{{ item.value === 'true' ? 'Habilitado (true)' : 'Deshabilitado (false)' }}</span>
                          </label>
                        } @else if (item.valueType === 'INT') {
                          <input
                            type="number"
                            min="1"
                            step="1"
                            [ngModel]="item.value"
                            (ngModelChange)="updateSettingDraft(item.key, $event?.toString() ?? '')"
                            class="ranch-input tabular-nums" />
                        } @else if (item.valueType === 'DECIMAL') {
                          <input
                            type="number"
                            min="1"
                            step="0.01"
                            [ngModel]="item.value"
                            (ngModelChange)="updateSettingDraft(item.key, $event?.toString() ?? '')"
                            class="ranch-input tabular-nums" />
                        } @else if (item.key === 'SUPPORT_WHATSAPP_TEMPLATE' || item.value.length > 80) {
                          <textarea
                            rows="3"
                            [ngModel]="item.value"
                            (ngModelChange)="updateSettingDraft(item.key, $event)"
                            class="ranch-input min-h-[84px] py-2"></textarea>
                        } @else {
                          <input
                            type="text"
                            [ngModel]="item.value"
                            (ngModelChange)="updateSettingDraft(item.key, $event)"
                            class="ranch-input" />
                        }

                        <p class="text-[11px] text-solar-muted">
                          Actualizado: {{ item.updatedAt | date:'short' }} · Por: {{ item.updatedBy || 'System' }}
                        </p>
                      </div>
                    }
                  </div>
                </section>
              }
            }
          </div>
        </main>
      </div>
    </div>
  `
})
export class SuperAdminComponent implements OnInit {
  private readonly api = inject(CorralApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  adminKey = '';
  readonly showAdminKey = signal(false);
  readonly unlocked = signal(false);
  readonly drawerOpen = signal(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true);
  readonly activeView = signal<SuperAdminView>('overview');

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly feedback = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);

  readonly overview = signal<SuperAdminOverview | null>(null);
  readonly farms = signal<SuperAdminFarm[]>([]);
  readonly allFarmsForDropdown = signal<SuperAdminFarm[]>([]);
  readonly payments = signal<SuperAdminPayment[]>([]);
  readonly settingsDraft = signal<SystemSettingItem[]>([]);

  readonly farmFilter = signal<SuperAdminFarmFilter>('ALL');
  farmSearch = '';
  paymentFarmIdFilter = '';
  paymentFromFilter = '';
  paymentToFilter = '';

  readonly activatingFarm = signal<SuperAdminFarm | null>(null);
  readonly statusFarm = signal<SuperAdminFarm | null>(null);

  readonly isJwtSuperAdmin = computed(() => {
    const role = this.auth.currentUser()?.role?.toUpperCase();
    return role === 'SUPERADMIN' || role === 'SUPER_ADMIN';
  });

  readonly filterChips: Array<{ value: SuperAdminFarmFilter; label: string }> = [
    { value: 'ALL', label: 'Todas' },
    { value: 'ACTIVE', label: 'Pagadas' },
    { value: 'EXPIRING_SOON', label: 'Por Vencerse' },
    { value: 'TRIAL', label: 'En Trial' },
    { value: 'LOCKED', label: 'Bloqueadas' }
  ];

  readonly activateForm = this.fb.nonNullable.group({
    amountBob: [100, [Validators.required, Validators.min(1)]],
    months: [1, [Validators.required, Validators.min(1)]],
    paymentMethod: ['WHATSAPP_QR', Validators.required],
    qrCodeRef: [''],
    planType: ['PRO', Validators.required],
    notes: ['Confirmado vía WhatsApp']
  });

  readonly statusForm = this.fb.nonNullable.group({
    action: ['EXTEND' as 'EXTEND' | 'LOCK', Validators.required],
    extendDays: [7, [Validators.min(1), Validators.max(365)]],
    reason: ['']
  });

  ngOnInit(): void {
    const stored = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(ADMIN_KEY_STORAGE) : null;
    if (stored) {
      this.adminKey = stored;
    }
    if (this.adminKey.trim() || this.isJwtSuperAdmin()) {
      this.connectSuperAdmin();
    }
  }

  isCompactViewport(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 1024;
  }

  toggleDrawer(): void {
    this.drawerOpen.update((v) => !v);
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
  }

  setView(view: SuperAdminView): void {
    this.activeView.set(view);
    if (this.isCompactViewport()) {
      this.drawerOpen.set(false);
    }
    if (this.unlocked()) {
      if (view === 'overview') this.loadOverview();
      if (view === 'farms') this.loadFarms();
      if (view === 'payments') this.loadPayments();
      if (view === 'settings') this.loadSettings();
    }
  }

  openFarmsWithFilter(filter: SuperAdminFarmFilter): void {
    this.farmFilter.set(filter);
    this.setView('farms');
  }

  connectSuperAdmin(): void {
    if (!this.adminKey.trim() && !this.isJwtSuperAdmin()) return;
    if (typeof sessionStorage !== 'undefined' && this.adminKey.trim()) {
      sessionStorage.setItem(ADMIN_KEY_STORAGE, this.adminKey.trim());
    }
    this.refreshAll();
  }

  lockSession(): void {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    }
    this.adminKey = '';
    this.unlocked.set(false);
    this.overview.set(null);
    this.farms.set([]);
    this.payments.set([]);
    this.settingsDraft.set([]);
  }

  refreshAll(): void {
    this.loading.set(true);
    this.errorMsg.set(null);
    this.api.superAdminOverview(this.adminKey).subscribe({
      next: (ov) => {
        this.overview.set(ov);
        this.unlocked.set(true);
        this.activateForm.patchValue({ amountBob: ov.defaultPlanPriceBob || 100 });
        this.loadFarms(true);
        this.loadPayments();
        this.loadSettings();
      },
      error: (err) => {
        this.loading.set(false);
        this.unlocked.set(false);
        this.errorMsg.set(err?.status === 401 || err?.status === 403
          ? 'Clave X-Admin-Key inválida o permisos insuficientes.'
          : 'No se pudo conectar con la consola SuperAdmin.');
      }
    });
  }

  loadOverview(): void {
    this.api.superAdminOverview(this.adminKey).subscribe({
      next: (ov) => this.overview.set(ov)
    });
  }

  changeFarmFilter(filter: SuperAdminFarmFilter): void {
    this.farmFilter.set(filter);
    this.loadFarms();
  }

  loadFarms(updateDropdown = false): void {
    this.loading.set(true);
    this.api.superAdminListFarms(this.adminKey, this.farmFilter(), this.farmSearch).subscribe({
      next: (list) => {
        this.loading.set(false);
        this.farms.set(list);
        if (updateDropdown || (this.farmFilter() === 'ALL' && !this.farmSearch.trim())) {
          this.allFarmsForDropdown.set(list);
        }
      },
      error: () => {
        this.loading.set(false);
        this.errorMsg.set('No se pudieron cargar las fincas.');
      }
    });
  }

  loadPayments(): void {
    this.api.superAdminListPayments(
      this.adminKey,
      this.paymentFarmIdFilter || undefined,
      this.paymentFromFilter || undefined,
      this.paymentToFilter || undefined
    ).subscribe({
      next: (list) => this.payments.set(list)
    });
  }

  loadSettings(): void {
    this.api.superAdminGetSettings(this.adminKey).subscribe({
      next: (list) => this.settingsDraft.set(list.map((item) => ({ ...item })))
    });
  }

  openActivateModal(farm: SuperAdminFarm): void {
    this.statusFarm.set(null);
    this.activatingFarm.set(farm);
    this.activateForm.patchValue({
      amountBob: this.overview()?.defaultPlanPriceBob || 100,
      months: 1,
      paymentMethod: 'WHATSAPP_QR',
      qrCodeRef: '',
      planType: 'PRO',
      notes: 'Confirmado vía WhatsApp'
    });
  }

  submitActivateFarm(): void {
    const farm = this.activatingFarm();
    if (!farm || this.activateForm.invalid) return;

    this.saving.set(true);
    this.feedback.set(null);
    this.errorMsg.set(null);

    const val = this.activateForm.getRawValue();
    this.api.superAdminActivateFarm(this.adminKey, farm.id, {
      farmId: farm.id,
      amountBob: Number(val.amountBob),
      months: Number(val.months),
      paymentMethod: val.paymentMethod,
      qrCodeRef: val.qrCodeRef || null,
      planType: val.planType,
      notes: val.notes || null
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.activatingFarm.set(null);
        this.feedback.set(`Licencia activada para ${farm.name} y pago registrado.`);
        this.refreshAll();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.title ?? 'No se pudo activar la finca.');
      }
    });
  }

  openStatusModal(farm: SuperAdminFarm): void {
    this.activatingFarm.set(null);
    this.statusFarm.set(farm);
    this.statusForm.reset({
      action: farm.isLocked ? 'EXTEND' : 'LOCK',
      extendDays: 7,
      reason: ''
    });
  }

  submitStatusUpdate(): void {
    const farm = this.statusFarm();
    if (!farm || this.statusForm.invalid) return;

    this.saving.set(true);
    this.feedback.set(null);
    this.errorMsg.set(null);

    const val = this.statusForm.getRawValue();
    this.api.superAdminUpdateFarmStatus(this.adminKey, farm.id, {
      action: val.action,
      extendDays: val.action === 'EXTEND' ? Number(val.extendDays) : null,
      reason: val.reason || null
    }).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.statusFarm.set(null);
        this.feedback.set(`Estado de ${updated.name} actualizado (${updated.planStatus}).`);
        this.refreshAll();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.title ?? 'No se pudo actualizar el estado.');
      }
    });
  }

  updateSettingDraft(key: string, value: string): void {
    this.settingsDraft.update((items) =>
      items.map((item) => (item.key === key ? { ...item, value } : item))
    );
  }

  saveSettings(): void {
    this.saving.set(true);
    this.feedback.set(null);
    this.errorMsg.set(null);

    const payload = {
      settings: this.settingsDraft().map((s) => ({
        key: s.key,
        value: String(s.value ?? '')
      }))
    };

    this.api.superAdminUpdateSettings(this.adminKey, payload).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.settingsDraft.set(updated.map((item) => ({ ...item })));
        this.feedback.set('Configuraciones globales guardadas y caché actualizada en vivo.');
        this.loadOverview();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.title ?? 'No se pudieron guardar las configuraciones.');
      }
    });
  }
}
