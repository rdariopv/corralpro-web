import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardSummary } from '../../core/models/api.models';
import { CorralApiService } from '../../core/services/corral-api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold">Tablero Operativo del Día</h1>
          <p class="text-sm text-solar-muted">Indicadores de alto contraste para decisión rápida en finca.</p>
        </div>
        <button type="button" (click)="load()" class="ranch-btn-secondary">Actualizar</button>
      </div>

      @if (errorMessage(); as error) {
        <div class="ranch-card border-ranch-danger bg-solar-danger-soft text-ranch-danger space-y-2">
          <p class="font-bold">{{ error }}</p>
          <button type="button" (click)="load()" class="ranch-btn-secondary min-h-[38px] px-3 text-sm">
            Reintentar conexión
          </button>
        </div>
      }

      @if (summary(); as data) {
        <!-- KPIs Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div class="ranch-card">
            <p class="text-xs font-bold uppercase text-solar-muted">Leche Hoy</p>
            <p class="text-4xl font-extrabold tabular-nums text-ranch-primary mt-2">{{ data.todayLiters | number:'1.1-1' }} L</p>
            <p class="text-sm text-solar-muted mt-1 tabular-nums">{{ data.milkingCowsCount }} vacas ordeñadas</p>
          </div>

          <div class="ranch-card">
            <p class="text-xs font-bold uppercase text-solar-muted">Promedio / Vaca</p>
            <p class="text-4xl font-extrabold tabular-nums mt-2">{{ data.avgLitersPerCow | number:'1.1-2' }} L</p>
            <p class="text-sm text-solar-muted mt-1 tabular-nums">{{ data.activeAnimalsCount }} animales activos</p>
          </div>

          <div class="ranch-card">
            <p class="text-xs font-bold uppercase text-solar-muted">Pastoreo Rotacional</p>
            <p class="text-4xl font-extrabold tabular-nums mt-2">{{ data.paddocksReadyCount }}</p>
            <p class="text-sm text-solar-muted mt-1 tabular-nums">Listos para ingreso · {{ data.paddocksOccupiedCount }} ocupados</p>
          </div>

          <div class="ranch-card">
            <p class="text-xs font-bold uppercase text-solar-muted">Auditoría Finca (30d)</p>
            <p class="text-4xl font-extrabold tabular-nums mt-2">{{ data.recentAuditsAverageScore | number:'1.0-1' }}%</p>
            <p class="text-sm text-solar-muted mt-1">
              {{ data.subscriptionStatus === 'ACTIVE' ? 'Licencia Verificada' : 'Operación Activa' }}
            </p>
          </div>
        </div>

        <!-- Worker / Milker Tracking -->
        <div class="ranch-card space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-lg font-extrabold">Tracking por Vaquero / Empleado (Hoy)</h2>
              <p class="text-xs text-solar-muted">Actividad diaria sincronizada por operario en ordeño, rotación y bitácora.</p>
            </div>
            <div class="flex items-center gap-4">
              <a routerLink="/users" class="text-sm font-bold text-ranch-secondary underline">+ Gestionar empleados</a>
              <a routerLink="/farm-events" class="text-sm font-bold text-ranch-primary underline">Ver bitácora</a>
            </div>
          </div>
          @if (data.workerTrackings && data.workerTrackings.length > 0) {
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="border-b border-ranch-border text-xs uppercase text-solar-muted">
                    <th class="py-2 pr-3 font-bold">Vaquero / Empleado</th>
                    <th class="py-2 px-3 font-bold">Rol</th>
                    <th class="py-2 px-3 font-bold text-right">Ordeños</th>
                    <th class="py-2 px-3 font-bold text-right">Litros Hoy</th>
                    <th class="py-2 px-3 font-bold text-right">Rotaciones</th>
                    <th class="py-2 pl-3 font-bold text-right">Novedades</th>
                  </tr>
                </thead>
                <tbody>
                  @for (worker of data.workerTrackings; track worker.workerId) {
                    <tr class="border-b border-ranch-border/60">
                      <td class="py-2.5 pr-3 font-bold">{{ worker.fullName }}</td>
                      <td class="py-2.5 px-3 text-xs font-semibold text-ranch-secondary">{{ worker.role }}</td>
                      <td class="py-2.5 px-3 text-right tabular-nums font-semibold">{{ worker.milkingCount }}</td>
                      <td class="py-2.5 px-3 text-right tabular-nums font-extrabold text-ranch-primary">{{ worker.litersMilked | number:'1.1-1' }} L</td>
                      <td class="py-2.5 px-3 text-right tabular-nums">{{ worker.movementsCount }}</td>
                      <td class="py-2.5 pl-3 text-right tabular-nums">{{ worker.eventsRecordedCount }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          } @else {
            <p class="text-sm text-solar-muted">Sin actividad registrada de vaqueros todavía para hoy.</p>
          }
        </div>

        <!-- Alerts -->
        <div class="ranch-card space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-extrabold">Alertas Productivas</h2>
            <a routerLink="/animals" class="text-sm font-bold text-ranch-primary underline">Ver hato y Kardex</a>
          </div>
          @if (data.alerts.length === 0) {
            <p class="text-sm text-solar-muted">Sin caídas bruscas de producción detectadas hoy.</p>
          } @else {
            <div class="space-y-2">
              @for (alert of data.alerts; track alert.animalEarTag) {
                <div class="rounded-lg border border-ranch-danger bg-solar-danger-soft px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span class="font-extrabold text-ranch-danger">Arete #{{ alert.animalEarTag }}</span>
                    <span class="text-sm text-ranch-ink ml-2">{{ alert.message }}</span>
                  </div>
                  <span class="text-xs font-bold uppercase text-ranch-danger">{{ alert.type }}</span>
                </div>
              }
            </div>
          }
        </div>
      } @else if (loading()) {
        <div class="ranch-card text-solar-muted font-semibold">Cargando resumen operativo...</div>
      }
    </div>
  `
})
export class DashboardComponent implements OnInit {
  private readonly api = inject(CorralApiService);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.api.getDashboardSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        if (err instanceof HttpErrorResponse) {
          if (err.status === 0) {
            this.errorMessage.set('No fue posible conectar con la API (CORS bloqueado o servicio Render en reposo despertando). Intenta de nuevo en unos segundos.');
            return;
          }
          if (err.status === 401) {
            this.errorMessage.set('Tu sesión expiró o no es válida para este servidor. Vuelve a iniciar sesión.');
            return;
          }
          this.errorMessage.set(`Error al obtener el resumen (HTTP ${err.status}): ${err.error?.title || err.message}`);
          return;
        }
        this.errorMessage.set('No fue posible obtener el resumen del dashboard. Verifica la conexión con la API.');
      }
    });
  }
}
