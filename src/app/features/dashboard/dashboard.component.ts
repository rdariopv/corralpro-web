import { CommonModule } from '@angular/common';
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
        <div class="ranch-card border-solar-danger bg-solar-danger-soft text-solar-danger font-semibold">
          {{ error }}
        </div>
      }

      @if (summary(); as data) {
        <!-- KPIs Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div class="ranch-card">
            <p class="text-xs font-bold uppercase text-solar-muted">Leche Hoy</p>
            <p class="text-4xl font-extrabold tabular-nums text-solar-ranch mt-2">{{ data.todayLiters | number:'1.1-1' }} L</p>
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
            <p class="text-sm text-solar-muted mt-1">Plan: {{ data.subscriptionStatus }} ({{ data.trialDaysRemaining }}d)</p>
          </div>
        </div>

        <!-- Alerts -->
        <div class="ranch-card space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-extrabold">Alertas Productivas</h2>
            <a routerLink="/animals" class="text-sm font-bold text-solar-ranch underline">Ver hato y Kardex</a>
          </div>
          @if (data.alerts.length === 0) {
            <p class="text-sm text-solar-muted">Sin caídas bruscas de producción detectadas hoy.</p>
          } @else {
            <div class="space-y-2">
              @for (alert of data.alerts; track alert.animalEarTag) {
                <div class="rounded-lg border border-solar-danger bg-solar-danger-soft px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span class="font-extrabold text-solar-danger">Arete #{{ alert.animalEarTag }}</span>
                    <span class="text-sm text-solar-ink ml-2">{{ alert.message }}</span>
                  </div>
                  <span class="text-xs font-bold uppercase text-solar-danger">{{ alert.type }}</span>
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
      error: () => {
        this.loading.set(false);
        this.errorMessage.set('No fue posible obtener el resumen del dashboard. Verifica la conexión con la API.');
      }
    });
  }
}
