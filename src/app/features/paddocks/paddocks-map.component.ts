import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import * as L from 'leaflet';
import { Paddock } from '../../core/models/api.models';
import { CorralApiService } from '../../core/services/corral-api.service';

@Component({
  selector: 'app-paddocks-map',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold">Pastoreo Rotacional y Mapa Leaflet</h1>
          <p class="text-sm text-solar-muted">Visualiza ocupación, días de descanso y registra entradas o salidas de potreros.</p>
        </div>
        <button type="button" (click)="showCreate.set(!showCreate())" class="ranch-btn-primary">
          {{ showCreate() ? 'Cerrar' : '+ Nuevo Potrero' }}
        </button>
      </div>

      @if (showCreate()) {
        <form [formGroup]="createForm" (ngSubmit)="createPaddock()" class="ranch-card grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Código *</label>
            <input type="text" formControlName="code" class="ranch-input" placeholder="P-01" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Nombre *</label>
            <input type="text" formControlName="name" class="ranch-input" placeholder="Potrero La Palma" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Hectáreas *</label>
            <input type="number" step="0.01" formControlName="areaHectares" class="ranch-input" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Días Meta Descanso *</label>
            <input type="number" formControlName="targetRestDays" class="ranch-input" />
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-bold uppercase mb-1">Forraje</label>
            <input type="text" formControlName="forageType" class="ranch-input" placeholder="Kikuyo / Estrella / Brachiaria" />
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-bold uppercase mb-1">GeoJSON Polígono (opcional)</label>
            <input type="text" formControlName="polygonGeojson" class="ranch-input" placeholder='{"type":"Polygon","coordinates":[...]}' />
          </div>
          <div class="md:col-span-4">
            <button type="submit" [disabled]="createForm.invalid" class="ranch-btn-primary">Guardar Potrero</button>
          </div>
        </form>
      }

      <!-- Leaflet Map -->
      <div class="ranch-card p-3 space-y-2">
        <div class="flex flex-wrap gap-3 text-xs font-bold px-1">
          <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-solar-ranch"></span> En Descanso (Listo/Recuperación)</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-solar-amber"></span> Ocupado</span>
          <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-solar-danger"></span> En Renovación</span>
        </div>
        <div #mapContainer class="w-full h-[360px] rounded-lg border border-solar-border z-0"></div>
      </div>

      <!-- Paddocks Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        @for (paddock of paddocks(); track paddock.id) {
          <div class="ranch-card flex flex-col justify-between gap-4">
            <div class="space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <span class="text-xs font-bold uppercase text-solar-muted">{{ paddock.code }} · {{ paddock.areaHectares }} ha</span>
                  <h2 class="text-lg font-extrabold">{{ paddock.name }}</h2>
                </div>
                <span class="px-2.5 py-1 rounded text-xs font-bold border"
                      [class.bg-solar-ranch]="paddock.status === 'Resting'"
                      [class.text-white]="paddock.status === 'Resting'"
                      [class.bg-solar-amber-soft]="paddock.status === 'Occupied'"
                      [class.text-solar-amber]="paddock.status === 'Occupied'">
                  {{ paddock.status }}
                </span>
              </div>
              <p class="text-sm text-solar-muted">Forraje: {{ paddock.forageType || 'No definido' }}</p>
              <p class="text-sm font-bold tabular-nums">
                Descanso actual: {{ paddock.restDaysCurrent }} / {{ paddock.targetRestDays }} días
              </p>
            </div>
            <button type="button" (click)="openMoveModal(paddock)" class="ranch-btn-secondary w-full">
              Registrar Entrada / Salida
            </button>
          </div>
        }
      </div>

      <!-- Quick Move Modal -->
      @if (selectedPaddock(); as target) {
        <div class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <form [formGroup]="moveForm" (ngSubmit)="submitMove()" class="ranch-card max-w-md w-full space-y-4">
            <h3 class="text-xl font-extrabold">Mover Potrero: {{ target.code }} — {{ target.name }}</h3>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Movimiento</label>
              <select formControlName="movementType" class="ranch-input">
                <option value="Entry">Entrada de Lote</option>
                <option value="Exit">Salida de Lote</option>
              </select>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Cabezas</label>
                <input type="number" formControlName="headCount" class="ranch-input" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Aforo (kg/m²)</label>
                <input type="number" step="0.01" formControlName="forageKgSqm" class="ranch-input" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Notas</label>
              <input type="text" formControlName="notes" class="ranch-input" />
            </div>
            @if (moveWarning(); as warn) {
              <div class="rounded bg-solar-amber-soft border border-solar-amber p-2.5 text-xs font-bold text-solar-amber">
                {{ warn }}
              </div>
            }
            <div class="flex gap-3">
              <button type="button" (click)="selectedPaddock.set(null)" class="ranch-btn-secondary flex-1">Cancelar</button>
              <button type="submit" [disabled]="moveForm.invalid" class="ranch-btn-primary flex-1">Confirmar</button>
            </div>
          </form>
        </div>
      }
    </div>
  `
})
export class PaddocksMapComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('mapContainer') mapContainer?: ElementRef<HTMLDivElement>;

  private readonly api = inject(CorralApiService);
  private readonly fb = inject(FormBuilder);

  readonly paddocks = signal<Paddock[]>([]);
  readonly showCreate = signal(false);
  readonly selectedPaddock = signal<Paddock | null>(null);
  readonly moveWarning = signal<string | null>(null);

  private map?: L.Map;
  private geoLayer?: L.LayerGroup;

  readonly createForm = this.fb.nonNullable.group({
    code: ['', Validators.required],
    name: ['', Validators.required],
    areaHectares: [2.5, [Validators.required, Validators.min(0.1)]],
    targetRestDays: [30, [Validators.required, Validators.min(1)]],
    forageType: [''],
    polygonGeojson: ['']
  });

  readonly moveForm = this.fb.nonNullable.group({
    movementType: ['Entry' as 'Entry' | 'Exit', Validators.required],
    headCount: [20, [Validators.required, Validators.min(1)]],
    forageKgSqm: [null as number | null],
    notes: ['']
  });

  ngOnInit(): void {
    this.loadPaddocks();
  }

  ngAfterViewInit(): void {
    if (!this.mapContainer) return;
    this.map = L.map(this.mapContainer.nativeElement).setView([6.2442, -75.5812], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.map);
    this.geoLayer = L.layerGroup().addTo(this.map);
    this.renderPolygons();
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  loadPaddocks(): void {
    this.api.listPaddocks().subscribe({
      next: (list) => {
        this.paddocks.set(list);
        this.renderPolygons();
      }
    });
  }

  createPaddock(): void {
    if (this.createForm.invalid) return;
    const raw = this.createForm.getRawValue();
    this.api.createPaddock({
      code: raw.code,
      name: raw.name,
      areaHectares: Number(raw.areaHectares),
      targetRestDays: Number(raw.targetRestDays),
      forageType: raw.forageType || null,
      polygonGeojson: raw.polygonGeojson || null
    }).subscribe({
      next: () => {
        this.showCreate.set(false);
        this.createForm.reset({ areaHectares: 2.5, targetRestDays: 30 });
        this.loadPaddocks();
      }
    });
  }

  openMoveModal(paddock: Paddock): void {
    this.moveWarning.set(null);
    this.selectedPaddock.set(paddock);
  }

  submitMove(): void {
    const paddock = this.selectedPaddock();
    if (!paddock || this.moveForm.invalid) return;
    const raw = this.moveForm.getRawValue();
    this.api.movePaddock(paddock.id, {
      movementType: raw.movementType,
      headCount: Number(raw.headCount),
      forageKgSqm: raw.forageKgSqm,
      notes: raw.notes || null
    }).subscribe({
      next: (res) => {
        if (res.earlyEntryWarning) {
          this.moveWarning.set(`Ingreso temprano: solo descansó ${res.restDaysAchieved ?? 0} días.`);
        } else {
          this.selectedPaddock.set(null);
        }
        this.loadPaddocks();
      }
    });
  }

  private renderPolygons(): void {
    if (!this.map || !this.geoLayer) return;
    this.geoLayer.clearLayers();
    const bounds = L.latLngBounds([]);

    for (const paddock of this.paddocks()) {
      if (!paddock.polygonGeojson) continue;
      try {
        const parsed = JSON.parse(paddock.polygonGeojson) as GeoJSON.GeoJsonObject;
        const color = paddock.status === 'Occupied' ? '#B45309' : paddock.status === 'Renovating' ? '#B91C1C' : '#1F5E3B';
        const layer = L.geoJSON(parsed, {
          style: { color, weight: 2.5, fillOpacity: 0.3 }
        }).bindPopup(`<strong>${paddock.code} — ${paddock.name}</strong><br/>Estado: ${paddock.status}<br/>Descanso: ${paddock.restDaysCurrent}/${paddock.targetRestDays}d`);
        layer.addTo(this.geoLayer);
        bounds.extend(layer.getBounds());
      } catch {
        // Ignore malformed GeoJSON strings gracefully
      }
    }

    if (bounds.isValid()) {
      this.map.fitBounds(bounds, { padding: [24, 24] });
    }
  }
}
