import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import * as L from 'leaflet';
import { Paddock } from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CorralApiService } from '../../core/services/corral-api.service';
import { FarmBrandingService } from '../../core/services/farm-branding.service';
import { PolygonBuilderOutput, PolygonPointBuilderComponent } from '../../shared/polygon-point-builder.component';

@Component({
  selector: 'app-paddocks-map',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, PolygonPointBuilderComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold">Pastoreo Rotacional y Mapa Leaflet</h1>
          <p class="text-sm text-solar-muted">Visualiza el perímetro de la propiedad, ocupación de potreros, días de descanso y arma polígonos punto por punto.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          @if (isOwner()) {
            <button type="button" (click)="togglePropertyPolygonEditor()"
                    [class]="showPropertyEditor() ? 'ranch-btn-leather' : 'ranch-btn-secondary'">
              {{ showPropertyEditor() ? 'Cerrar Perímetro' : 'Polígono de la Propiedad' }}
            </button>
          }
          <button type="button" (click)="toggleCreate()" class="ranch-btn-primary">
            {{ showCreate() && !editingPaddockId() ? 'Cerrar' : '+ Nuevo Potrero' }}
          </button>
        </div>
      </div>

      @if (feedbackMsg(); as msg) {
        <div class="ranch-card border-ranch-primary bg-ranch-primary-light text-ranch-primary font-bold flex items-center justify-between">
          <span>{{ msg }}</span>
          <button type="button" (click)="feedbackMsg.set(null)" class="text-xs underline">Ocultar</button>
        </div>
      }
      @if (errorMsg(); as err) {
        <div class="ranch-card border-ranch-danger bg-solar-danger-soft text-ranch-danger font-bold">
          {{ err }}
        </div>
      }

      @if (showPropertyEditor() && isOwner()) {
        <div class="ranch-card border-2 border-ranch-secondary space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-ranch-border pb-2">
            <div>
              <h2 class="text-lg font-extrabold text-ranch-secondary">Perímetro de la Propiedad (Solo Owner)</h2>
              <p class="text-xs text-solar-muted">Marca los vértices uno a uno en el mapa o ingresa coordenadas para armar el polígono de toda la finca.</p>
            </div>
            <button type="button" (click)="showPropertyEditor.set(false)" class="text-xs font-bold text-solar-muted">Cerrar</button>
          </div>

          <app-polygon-point-builder
            title="Vértices de la Propiedad"
            strokeColor="#6B4226"
            [initialGeojson]="farmBranding()?.polygonGeojson"
            [centerLat]="farmBranding()?.corralLat"
            [centerLng]="farmBranding()?.corralLng"
            (polygonChange)="onPropertyPolygonChanged($event)" />

          <div class="flex justify-end gap-2">
            <button type="button" (click)="showPropertyEditor.set(false)" class="ranch-btn-secondary">Cancelar</button>
            <button type="button" (click)="savePropertyPolygon()" [disabled]="saving()" class="ranch-btn-leather">
              {{ saving() ? 'Guardando...' : 'Guardar Polígono de la Propiedad' }}
            </button>
          </div>
        </div>
      }

      @if (showCreate()) {
        <form [formGroup]="createForm" (ngSubmit)="savePaddock()" class="ranch-card grid grid-cols-1 md:grid-cols-4 gap-4 border-2"
              [class.border-ranch-secondary]="!!editingPaddockId()"
              [class.border-ranch-border]="!editingPaddockId()">
          @if (editingPaddockId()) {
            <div class="md:col-span-4 flex items-center justify-between border-b border-ranch-border pb-2">
              <span class="text-sm font-extrabold text-ranch-secondary">
                Editando Potrero {{ createForm.controls.code.value }} (Solo Owner)
              </span>
              <button type="button" (click)="closeForm()" class="text-xs font-bold text-solar-muted">Cancelar</button>
            </div>
          }
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Código *</label>
            <input type="text" formControlName="code" class="ranch-input uppercase" placeholder="P-01" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Nombre *</label>
            <input type="text" formControlName="name" class="ranch-input" placeholder="Potrero La Palma" />
          </div>
          <div>
            <div class="flex items-center justify-between gap-1 mb-1">
              <label class="block text-xs font-bold uppercase">Hectáreas *</label>
              @if (paddockPolygonHa() > 0) {
                <button type="button" (click)="applyCalculatedArea()" class="text-[11px] font-bold text-ranch-primary underline">
                  Usar ~{{ paddockPolygonHa() }} ha
                </button>
              }
            </div>
            <input type="number" step="0.01" min="0.1" formControlName="areaHectares" class="ranch-input" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Días Meta Descanso *</label>
            <input type="number" min="1" formControlName="targetRestDays" class="ranch-input" />
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-bold uppercase mb-1">Forraje</label>
            <input type="text" formControlName="forageType" class="ranch-input" placeholder="Kikuyo / Estrella / Brachiaria" />
          </div>
          @if (editingPaddockId()) {
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Estado</label>
              <select formControlName="status" class="ranch-input">
                <option value="Resting">En Descanso (Resting)</option>
                <option value="Occupied">Ocupado (Occupied)</option>
                <option value="Renovating">En Renovación (Renovating)</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Centro de Costo</label>
              <input type="text" formControlName="costCenterCode" class="ranch-input" placeholder="GRAZING" />
            </div>
          }
          <div class="md:col-span-4">
            <app-polygon-point-builder
              title="Polígono del Potrero (Haz clic en el ícono Polígono del mapa y marca los vértices)"
              strokeColor="#2D5A27"
              [initialGeojson]="paddockBuilderInitialGeojson()"
              [referenceGeojson]="farmBranding()?.polygonGeojson"
              [centerLat]="farmBranding()?.corralLat"
              [centerLng]="farmBranding()?.corralLng"
              [autoStartDrawing]="autoStartPolygonDraw()"
              (polygonChange)="onPaddockPolygonChanged($event)" />
          </div>
          <div class="md:col-span-4 flex justify-end gap-2">
            @if (editingPaddockId()) {
              <button type="button" (click)="closeForm()" class="ranch-btn-secondary">Cancelar</button>
            }
            <button type="submit" [disabled]="createForm.invalid || saving()" class="ranch-btn-primary">
              {{ saving() ? 'Guardando...' : (editingPaddockId() ? 'Guardar Cambios' : 'Guardar Potrero') }}
            </button>
          </div>
        </form>
      }

      <!-- Leaflet Map -->
      <div
        [class.fixed]="isMainMapFullscreen()"
        [class.inset-0]="isMainMapFullscreen()"
        [class.z-[900]]="isMainMapFullscreen()"
        [class.flex]="isMainMapFullscreen()"
        [class.flex-col]="isMainMapFullscreen()"
        [class.p-4]="isMainMapFullscreen()"
        [class.bg-ranch-bg]="isMainMapFullscreen()"
        class="ranch-card p-3 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 px-1 shrink-0">
          <div class="flex flex-wrap gap-3 text-xs font-bold">
            <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-sm border-2 border-dashed border-ranch-secondary bg-ranch-secondary/20"></span> Perímetro Propiedad</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-solar-ranch"></span> En Descanso (Listo/Recuperación)</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-solar-amber"></span> Ocupado</span>
            <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded-full bg-solar-danger"></span> En Renovación</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              (click)="startDrawingNewPaddock()"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ranch-primary-light border border-ranch-primary text-ranch-primary text-xs font-extrabold hover:opacity-90">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                <polygon points="12 3 21 9 18 20 6 20 3 9 12 3" stroke-linejoin="round" />
              </svg>
              <span>Dibujar Polígono de Potrero</span>
            </button>
            <button
              type="button"
              (click)="toggleMainMapFullscreen()"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-ranch-border text-ranch-ink text-xs font-extrabold hover:border-ranch-primary">
              {{ isMainMapFullscreen() ? 'Salir pantalla completa (Esc)' : 'Expandir mapa' }}
            </button>
          </div>
        </div>
        <div
          #mapContainer
          [class.flex-1]="isMainMapFullscreen()"
          [class.min-h-[300px]]="isMainMapFullscreen()"
          [class.h-[360px]]="!isMainMapFullscreen()"
          class="w-full rounded-lg border border-solar-border z-0"></div>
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
            <div class="flex flex-col sm:flex-row gap-2">
              @if (isOwner()) {
                <button type="button" (click)="startEdit(paddock)" class="ranch-btn-leather flex-1">
                  Editar
                </button>
              }
              <button type="button" (click)="openMoveModal(paddock)" class="ranch-btn-secondary flex-1">
                Registrar Entrada / Salida
              </button>
            </div>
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
  private readonly authService = inject(AuthService);
  private readonly brandingService = inject(FarmBrandingService);
  private readonly fb = inject(FormBuilder);

  readonly paddocks = signal<Paddock[]>([]);
  readonly farmBranding = this.brandingService.branding;
  readonly showCreate = signal(false);
  readonly showPropertyEditor = signal(false);
  readonly isMainMapFullscreen = signal(false);
  readonly autoStartPolygonDraw = signal(false);
  readonly editingPaddockId = signal<string | null>(null);
  readonly paddockBuilderInitialGeojson = signal<string | null>(null);
  readonly paddockPolygonHa = signal(0);
  readonly propertyPolygonDraft = signal<string | null>(null);
  readonly propertyPolygonCentroid = signal<{ lat: number; lng: number } | null>(null);
  readonly saving = signal(false);
  readonly feedbackMsg = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly selectedPaddock = signal<Paddock | null>(null);
  readonly moveWarning = signal<string | null>(null);
  readonly isOwner = computed(() => this.authService.currentUser()?.role?.toUpperCase() === 'OWNER');

  private map?: L.Map;
  private geoLayer?: L.LayerGroup;

  readonly createForm = this.fb.nonNullable.group({
    code: ['', Validators.required],
    name: ['', Validators.required],
    areaHectares: [2.5, [Validators.required, Validators.min(0.1)]],
    targetRestDays: [30, [Validators.required, Validators.min(1)]],
    forageType: [''],
    status: ['Resting', Validators.required],
    costCenterCode: ['GRAZING'],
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
    const farm = this.farmBranding();
    const initialLat = farm?.corralLat ?? -17.7833;
    const initialLng = farm?.corralLng ?? -63.1821;
    this.map = L.map(this.mapContainer.nativeElement).setView([initialLat, initialLng], 14);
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

  togglePropertyPolygonEditor(): void {
    if (!this.isOwner()) return;
    this.showCreate.set(false);
    this.editingPaddockId.set(null);
    this.errorMsg.set(null);
    this.propertyPolygonDraft.set(this.farmBranding()?.polygonGeojson ?? null);
    this.showPropertyEditor.update((v) => !v);
  }

  onPropertyPolygonChanged(event: PolygonBuilderOutput): void {
    this.propertyPolygonDraft.set(event.geojson);
    this.propertyPolygonCentroid.set(event.centroid);
  }

  savePropertyPolygon(): void {
    const farm = this.farmBranding();
    if (!farm || !this.isOwner()) return;
    this.saving.set(true);
    this.errorMsg.set(null);
    const centroid = this.propertyPolygonCentroid();

    this.authService.updateFarmBranding({
      name: farm.name,
      nickname: farm.nickname,
      logoUrl: farm.logoUrl,
      countryCode: farm.countryCode,
      timeZone: farm.timeZone,
      phone: farm.phone,
      corralLat: farm.corralLat ?? centroid?.lat ?? null,
      corralLng: farm.corralLng ?? centroid?.lng ?? null,
      allowedRadiusMeters: farm.allowedRadiusMeters,
      polygonGeojson: this.propertyPolygonDraft() ?? ''
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.showPropertyEditor.set(false);
        this.feedbackMsg.set('Polígono de la propiedad actualizado correctamente.');
        this.renderPolygons();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.title || 'No se pudo guardar el polígono de la propiedad.');
      }
    });
  }

  toggleCreate(): void {
    this.showPropertyEditor.set(false);
    this.autoStartPolygonDraw.set(false);
    if (this.showCreate() && !this.editingPaddockId()) {
      this.closeForm();
      return;
    }
    this.editingPaddockId.set(null);
    this.paddockBuilderInitialGeojson.set(null);
    this.paddockPolygonHa.set(0);
    this.errorMsg.set(null);
    this.createForm.reset({
      code: '',
      name: '',
      areaHectares: 2.5,
      targetRestDays: 30,
      forageType: '',
      status: 'Resting',
      costCenterCode: 'GRAZING',
      polygonGeojson: ''
    });
    this.showCreate.set(true);
  }

  startDrawingNewPaddock(): void {
    this.isMainMapFullscreen.set(false);
    this.showPropertyEditor.set(false);
    this.editingPaddockId.set(null);
    this.paddockBuilderInitialGeojson.set(null);
    this.paddockPolygonHa.set(0);
    this.autoStartPolygonDraw.set(true);
    this.errorMsg.set(null);
    this.createForm.reset({
      code: '',
      name: '',
      areaHectares: 2.5,
      targetRestDays: 30,
      forageType: '',
      status: 'Resting',
      costCenterCode: 'GRAZING',
      polygonGeojson: ''
    });
    this.showCreate.set(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  toggleMainMapFullscreen(): void {
    this.isMainMapFullscreen.update((v) => !v);
    setTimeout(() => this.map?.invalidateSize(), 120);
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isMainMapFullscreen()) {
      this.isMainMapFullscreen.set(false);
      setTimeout(() => this.map?.invalidateSize(), 120);
    }
  }

  startEdit(paddock: Paddock): void {
    if (!this.isOwner()) return;
    this.showPropertyEditor.set(false);
    this.editingPaddockId.set(paddock.id);
    this.paddockBuilderInitialGeojson.set(paddock.polygonGeojson ?? null);
    this.paddockPolygonHa.set(0);
    this.errorMsg.set(null);
    this.feedbackMsg.set(null);
    this.createForm.reset({
      code: paddock.code,
      name: paddock.name,
      areaHectares: paddock.areaHectares,
      targetRestDays: paddock.targetRestDays,
      forageType: paddock.forageType ?? '',
      status: paddock.status || 'Resting',
      costCenterCode: paddock.costCenterCode || 'GRAZING',
      polygonGeojson: paddock.polygonGeojson ?? ''
    });
    this.showCreate.set(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  onPaddockPolygonChanged(event: PolygonBuilderOutput): void {
    this.createForm.patchValue({ polygonGeojson: event.geojson ?? '' });
    this.paddockPolygonHa.set(event.approxHectares);
  }

  applyCalculatedArea(): void {
    const ha = this.paddockPolygonHa();
    if (ha > 0) {
      this.createForm.patchValue({ areaHectares: ha });
    }
  }

  closeForm(): void {
    this.showCreate.set(false);
    this.editingPaddockId.set(null);
  }

  savePaddock(): void {
    if (this.createForm.invalid) return;
    this.saving.set(true);
    this.errorMsg.set(null);
    const raw = this.createForm.getRawValue();
    const editingId = this.editingPaddockId();

    const basePayload = {
      code: raw.code.trim().toUpperCase(),
      name: raw.name.trim(),
      areaHectares: Number(raw.areaHectares),
      targetRestDays: Number(raw.targetRestDays),
      forageType: raw.forageType.trim() || null,
      costCenterCode: raw.costCenterCode.trim() || 'GRAZING',
      polygonGeojson: raw.polygonGeojson.trim() || null
    };

    const req$ = editingId
      ? this.api.updatePaddock(editingId, { ...basePayload, status: raw.status })
      : this.api.createPaddock(basePayload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.closeForm();
        this.feedbackMsg.set(
          editingId
            ? `Potrero ${saved.code} actualizado correctamente.`
            : `Potrero ${saved.code} creado correctamente.`
        );
        this.loadPaddocks();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.title || err?.error?.message || 'No se pudo guardar el potrero.');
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

    const propertyGeojson = this.farmBranding()?.polygonGeojson;
    if (propertyGeojson) {
      try {
        const parsedFarm = JSON.parse(propertyGeojson) as GeoJSON.GeoJsonObject;
        const farmLayer = L.geoJSON(parsedFarm, {
          style: {
            color: '#6B4226',
            weight: 2.5,
            dashArray: '6 5',
            fillColor: '#6B4226',
            fillOpacity: 0.08
          }
        }).bindPopup(`<strong>Propiedad: ${this.farmBranding()?.name || 'Finca'}</strong>`);
        farmLayer.addTo(this.geoLayer);
        bounds.extend(farmLayer.getBounds());
      } catch {
        // Ignore malformed farm GeoJSON gracefully
      }
    }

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
