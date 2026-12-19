import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface PolygonBuilderOutput {
  geojson: string | null;
  pointsCount: number;
  approxHectares: number;
  centroid: GeoPoint | null;
}

@Component({
  selector: 'app-polygon-point-builder',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div
      [class.fixed]="isFullscreen()"
      [class.inset-0]="isFullscreen()"
      [class.z-[1000]]="isFullscreen()"
      [class.flex]="isFullscreen()"
      [class.flex-col]="isFullscreen()"
      [class.p-3]="isFullscreen()"
      [class.md:p-5]="isFullscreen()"
      [class.rounded-xl]="!isFullscreen()"
      [class.border-[1.5px]]="!isFullscreen()"
      [class.border-ranch-border]="!isFullscreen()"
      [class.p-3.5]="!isFullscreen()"
      class="bg-ranch-bg space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div>
          <p class="text-sm font-extrabold text-ranch-ink">{{ title }}</p>
          <p class="text-xs text-solar-muted">
            @if (drawMode()) {
              <strong class="text-ranch-primary">Modo Dibujo activo:</strong> Haz clic en el mapa para ir marcando cada vértice (clic en el punto #1 o en ✓ para cerrar).
            } @else {
              Pulsa el <strong>ícono de polígono</strong> en la esquina del mapa para dibujar punto por punto, o arrastra los vértices existentes.
            }
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-xs font-extrabold tabular-nums">
          <span class="px-2.5 py-1 rounded bg-white border border-ranch-border">
            {{ points().length }} {{ points().length === 1 ? 'punto' : 'puntos' }}
          </span>
          @if (points().length >= 3) {
            <span class="px-2.5 py-1 rounded bg-ranch-primary-light border border-ranch-primary text-ranch-primary">
              ~{{ approxHectares() | number:'1.2-2' }} ha
            </span>
          }
          <button
            type="button"
            (click)="toggleFullscreen()"
            class="px-2.5 py-1 rounded bg-white border border-ranch-border text-ranch-ink hover:border-ranch-primary inline-flex items-center gap-1">
            @if (isFullscreen()) {
              <span>Salir pantalla completa (Esc)</span>
            } @else {
              <span>Expandir mapa</span>
            }
          </button>
        </div>
      </div>

      <!-- Map + GIS Polygon Toolbar -->
      <div class="relative" [class.flex-1]="isFullscreen()" [class.min-h-0]="isFullscreen()">
        <div
          #mapEl
          [class.cursor-crosshair]="drawMode()"
          [class.h-full]="isFullscreen()"
          [class.min-h-[300px]]="isFullscreen()"
          [class.h-[280px]]="!isFullscreen()"
          class="w-full rounded-lg border border-ranch-border z-0">
        </div>

        <!-- Map Drawing Toolbar (top-right inside map) -->
        <div class="absolute top-2.5 right-2.5 z-[400] flex items-center gap-1 rounded-lg bg-white/95 border-[1.5px] border-ranch-border p-1 shadow-md">
          <button
            type="button"
            (click)="setDrawMode(false)"
            [class.bg-ranch-secondary]="!drawMode()"
            [class.text-white]="!drawMode()"
            [class.text-ranch-ink]="drawMode()"
            title="Mover mapa / Arrastrar vértices"
            aria-label="Modo mover mapa"
            class="w-9 h-9 rounded-md flex items-center justify-center hover:bg-ranch-bg transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 11l7-7 7 7M5 19l7-7 7 7" />
            </svg>
          </button>

          <button
            type="button"
            (click)="setDrawMode(true)"
            [class.bg-ranch-primary]="drawMode()"
            [class.text-white]="drawMode()"
            [class.text-ranch-primary]="!drawMode()"
            title="Dibujar polígono punto por punto"
            aria-label="Seleccionar herramienta polígono"
            class="h-9 px-2.5 rounded-md flex items-center gap-1.5 font-extrabold text-xs hover:bg-ranch-primary-light transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
              <polygon points="12 3 21 9 18 20 6 20 3 9 12 3" stroke-linejoin="round" />
              <circle cx="12" cy="3" r="1.4" fill="currentColor" />
              <circle cx="21" cy="9" r="1.4" fill="currentColor" />
              <circle cx="18" cy="20" r="1.4" fill="currentColor" />
              <circle cx="6" cy="20" r="1.4" fill="currentColor" />
              <circle cx="3" cy="9" r="1.4" fill="currentColor" />
            </svg>
            <span class="hidden sm:inline">{{ drawMode() ? 'Dibujando...' : 'Polígono' }}</span>
          </button>

          @if (drawMode() && points().length >= 3) {
            <button
              type="button"
              (click)="finishDrawing()"
              title="Finalizar polígono"
              aria-label="Finalizar polígono"
              class="h-9 px-2.5 rounded-md bg-ranch-primary-light text-ranch-primary border border-ranch-primary font-extrabold text-xs hover:opacity-90">
              ✓ Cerrar
            </button>
          }

          @if (points().length > 0) {
            <button
              type="button"
              (click)="undoLastPoint()"
              title="Deshacer último punto"
              aria-label="Deshacer último punto"
              class="w-9 h-9 rounded-md flex items-center justify-center text-ranch-secondary hover:bg-ranch-secondary-light transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 14l-4-4m0 0l4-4m-4 4h11a4 4 0 010 8h-1" />
              </svg>
            </button>
            <button
              type="button"
              (click)="clearPoints()"
              title="Limpiar polígono"
              aria-label="Limpiar polígono"
              class="w-9 h-9 rounded-md flex items-center justify-center text-ranch-danger hover:bg-solar-danger-soft transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          }

          <button
            type="button"
            (click)="toggleFullscreen()"
            [title]="isFullscreen() ? 'Salir de pantalla completa (Esc)' : 'Expandir mapa a pantalla completa'"
            [attr.aria-label]="isFullscreen() ? 'Salir de pantalla completa' : 'Expandir mapa'"
            class="w-9 h-9 rounded-md flex items-center justify-center text-ranch-ink hover:bg-ranch-bg transition-colors border-l border-ranch-border">
            @if (isFullscreen()) {
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
              </svg>
            } @else {
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </svg>
            }
          </button>
        </div>
      </div>

      <!-- Point Controls -->
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
        <div class="sm:col-span-4">
          <label class="block text-[11px] font-bold uppercase mb-1">Latitud del punto</label>
          <input
            type="number"
            step="0.000001"
            [(ngModel)]="manualLat"
            [ngModelOptions]="{ standalone: true }"
            class="ranch-input min-h-[38px] text-sm tabular-nums"
            placeholder="-17.783300" />
        </div>
        <div class="sm:col-span-4">
          <label class="block text-[11px] font-bold uppercase mb-1">Longitud del punto</label>
          <input
            type="number"
            step="0.000001"
            [(ngModel)]="manualLng"
            [ngModelOptions]="{ standalone: true }"
            class="ranch-input min-h-[38px] text-sm tabular-nums"
            placeholder="-63.182100" />
        </div>
        <div class="sm:col-span-4 flex flex-wrap gap-2">
          <button
            type="button"
            (click)="addManualPoint()"
            class="ranch-btn-primary min-h-[38px] px-3 py-1.5 text-xs flex-1">
            + Agregar Punto
          </button>
          <button
            type="button"
            (click)="addCurrentGpsPoint()"
            class="ranch-btn-secondary min-h-[38px] px-3 py-1.5 text-xs">
            + GPS Actual
          </button>
        </div>
      </div>

      @if (gpsHint(); as hint) {
        <p class="text-xs font-semibold text-ranch-secondary">{{ hint }}</p>
      }

      @if (points().length > 0 && points().length < 3) {
        <div class="rounded-lg bg-ranch-secondary-light border border-ranch-secondary px-3 py-2 text-xs font-bold text-ranch-secondary">
          Agrega al menos {{ 3 - points().length }} {{ 3 - points().length === 1 ? 'punto más' : 'puntos más' }} para cerrar el polígono.
        </div>
      }

      <!-- Vertex List + Undo/Clear -->
      @if (points().length > 0) {
        <div class="space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-bold uppercase text-solar-muted">Vértices cargados ({{ points().length }})</span>
            <div class="flex gap-2">
              <button type="button" (click)="undoLastPoint()" class="text-xs font-bold text-ranch-secondary underline">
                Deshacer último
              </button>
              <button type="button" (click)="clearPoints()" class="text-xs font-bold text-ranch-danger underline">
                Limpiar puntos
              </button>
            </div>
          </div>

          <div class="max-h-28 overflow-y-auto flex flex-wrap gap-1.5">
            @for (pt of points(); track $index) {
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-ranch-border text-xs font-semibold tabular-nums">
                <strong class="text-ranch-primary">#{{ $index + 1 }}</strong>
                <span>{{ pt.lat | number:'1.5-5' }}, {{ pt.lng | number:'1.5-5' }}</span>
                <button
                  type="button"
                  (click)="removePoint($index)"
                  class="text-ranch-danger font-extrabold ml-0.5"
                  [attr.aria-label]="'Eliminar punto ' + ($index + 1)">
                  ✕
                </button>
              </span>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class PolygonPointBuilderComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapEl') mapEl?: ElementRef<HTMLDivElement>;

  @Input() title = 'Constructor de Polígono (Punto por Punto)';
  @Input() strokeColor = '#2D5A27';
  @Input() initialGeojson: string | null | undefined = null;
  @Input() referenceGeojson: string | null | undefined = null;
  @Input() centerLat: number | null | undefined = null;
  @Input() centerLng: number | null | undefined = null;
  @Input() autoStartDrawing = false;

  @Output() readonly polygonChange = new EventEmitter<PolygonBuilderOutput>();

  readonly points = signal<GeoPoint[]>([]);
  readonly approxHectares = signal(0);
  readonly gpsHint = signal<string | null>(null);
  readonly drawMode = signal(false);
  readonly isFullscreen = signal(false);

  manualLat: number | null = null;
  manualLng: number | null = null;

  private map?: L.Map;
  private refLayer?: L.LayerGroup;
  private drawLayer?: L.LayerGroup;
  private previewLayer?: L.LayerGroup;
  private lastLoadedGeojson: string | null | undefined = undefined;

  ngAfterViewInit(): void {
    if (!this.mapEl) return;

    const initialLat = this.isValidCoord(this.centerLat) ? Number(this.centerLat) : -17.7833;
    const initialLng = this.isValidCoord(this.centerLng) ? Number(this.centerLng) : -63.1821;

    this.map = L.map(this.mapEl.nativeElement).setView([initialLat, initialLng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.map);

    this.refLayer = L.layerGroup().addTo(this.map);
    this.drawLayer = L.layerGroup().addTo(this.map);
    this.previewLayer = L.layerGroup().addTo(this.map);

    this.map.on('click', (ev: L.LeafletMouseEvent) => {
      if (!this.drawMode()) return;
      this.appendPoint(ev.latlng.lat, ev.latlng.lng, false);
    });

    this.map.on('mousemove', (ev: L.LeafletMouseEvent) => {
      this.renderRubberBand(ev.latlng);
    });

    this.syncInitialPoints();
    this.renderReference();
    this.renderShape(true);
    if (this.autoStartDrawing && this.points().length === 0) {
      this.setDrawMode(true);
    }

    setTimeout(() => this.map?.invalidateSize(), 150);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialGeojson'] && this.initialGeojson !== this.lastLoadedGeojson) {
      this.syncInitialPoints();
      this.renderShape(true);
    }
    if (changes['referenceGeojson']) {
      this.renderReference();
    }
    if ((changes['centerLat'] || changes['centerLng']) && this.points().length === 0 && this.map) {
      if (this.isValidCoord(this.centerLat) && this.isValidCoord(this.centerLng)) {
        this.map.setView([Number(this.centerLat), Number(this.centerLng)], Math.max(this.map.getZoom(), 15));
      }
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  addManualPoint(): void {
    const lat = Number(this.manualLat);
    const lng = Number(this.manualLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      this.gpsHint.set('Ingresa coordenadas válidas (Lat entre -90 y 90, Lng entre -180 y 180).');
      return;
    }
    this.gpsHint.set(null);
    this.appendPoint(lat, lng, true);
    this.manualLat = null;
    this.manualLng = null;
  }

  addCurrentGpsPoint(): void {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.gpsHint.set('GPS no disponible en este navegador.');
      return;
    }
    this.gpsHint.set('Obteniendo punto GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        this.appendPoint(lat, lng, true);
        this.gpsHint.set(`Punto GPS agregado (${lat.toFixed(5)}, ${lng.toFixed(5)}).`);
      },
      () => this.gpsHint.set('No se pudo obtener ubicación actual.'),
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }

  removePoint(index: number): void {
    this.points.update((list) => list.filter((_, i) => i !== index));
    this.commitChange(false);
  }

  undoLastPoint(): void {
    this.points.update((list) => list.slice(0, -1));
    this.commitChange(false);
  }

  clearPoints(): void {
    this.points.set([]);
    this.gpsHint.set(null);
    this.previewLayer?.clearLayers();
    this.commitChange(false);
  }

  setDrawMode(active: boolean): void {
    this.drawMode.set(active);
    if (!active) {
      this.previewLayer?.clearLayers();
    }
    this.applyCursorStyle();
    this.renderShape(false);
  }

  finishDrawing(): void {
    if (this.points().length >= 3) {
      this.setDrawMode(false);
    }
  }

  toggleFullscreen(): void {
    this.isFullscreen.update((v) => !v);
    setTimeout(() => this.map?.invalidateSize(), 120);
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isFullscreen()) {
      this.isFullscreen.set(false);
      setTimeout(() => this.map?.invalidateSize(), 120);
    }
  }

  private applyCursorStyle(): void {
    if (!this.map) return;
    const container = this.map.getContainer();
    container.style.cursor = this.drawMode() ? 'crosshair' : '';
  }

  private renderRubberBand(cursor: L.LatLng): void {
    if (!this.previewLayer) return;
    this.previewLayer.clearLayers();
    if (!this.drawMode()) return;

    const pts = this.points();
    if (pts.length === 0) return;

    const guidePoints: L.LatLngExpression[] = [
      L.latLng(pts[pts.length - 1].lat, pts[pts.length - 1].lng),
      cursor
    ];
    if (pts.length >= 2) {
      guidePoints.push(L.latLng(pts[0].lat, pts[0].lng));
    }

    L.polyline(guidePoints, {
      color: this.strokeColor,
      weight: 2,
      dashArray: '4 6',
      opacity: 0.75,
      interactive: false
    }).addTo(this.previewLayer);
  }

  private appendPoint(lat: number, lng: number, panMap: boolean): void {
    const rounded = {
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6))
    };
    this.points.update((list) => [...list, rounded]);
    if (panMap && this.map) {
      this.map.panTo([rounded.lat, rounded.lng]);
    }
    this.commitChange(false);
  }

  private syncInitialPoints(): void {
    this.lastLoadedGeojson = this.initialGeojson;
    const parsed = this.parsePolygonGeojson(this.initialGeojson);
    this.points.set(parsed);
    const ha = this.calculateHectares(parsed);
    this.approxHectares.set(ha);
  }

  private commitChange(fitBounds: boolean): void {
    const pts = this.points();
    const ha = this.calculateHectares(pts);
    this.approxHectares.set(ha);

    this.renderShape(fitBounds);

    const geojson = pts.length >= 3 ? this.buildGeoJson(pts) : null;
    const centroid = this.computeCentroid(pts);
    this.lastLoadedGeojson = geojson;

    this.polygonChange.emit({
      geojson,
      pointsCount: pts.length,
      approxHectares: ha,
      centroid
    });
  }

  private renderReference(): void {
    if (!this.map || !this.refLayer) return;
    this.refLayer.clearLayers();
    if (!this.referenceGeojson) return;

    try {
      const parsed = JSON.parse(this.referenceGeojson) as GeoJSON.GeoJsonObject;
      const layer = L.geoJSON(parsed, {
        style: {
          color: '#6B4226',
          weight: 2,
          dashArray: '6 5',
          fillColor: '#6B4226',
          fillOpacity: 0.08
        }
      }).bindPopup('Perímetro de la propiedad');
      layer.addTo(this.refLayer);

      if (this.points().length === 0 && layer.getBounds().isValid()) {
        this.map.fitBounds(layer.getBounds(), { padding: [24, 24] });
      }
    } catch {
      // Ignore malformed reference GeoJSON
    }
  }

  private renderShape(fitBounds: boolean): void {
    if (!this.map || !this.drawLayer) return;
    this.drawLayer.clearLayers();

    const pts = this.points();
    if (pts.length === 0) return;

    const latLngs = pts.map((p) => L.latLng(p.lat, p.lng));

    if (pts.length >= 3) {
      L.polygon(latLngs, {
        color: this.strokeColor,
        weight: 2.5,
        fillColor: this.strokeColor,
        fillOpacity: 0.25
      }).addTo(this.drawLayer);
    } else if (pts.length === 2) {
      L.polyline(latLngs, {
        color: this.strokeColor,
        weight: 2.5,
        dashArray: '5 5'
      }).addTo(this.drawLayer);
    }

    pts.forEach((pt, idx) => {
      const isClosingAnchor = this.drawMode() && idx === 0 && pts.length >= 3;
      const icon = L.divIcon({
        className: 'ranch-vertex-pin',
        html: `<div style="width:${isClosingAnchor ? 26 : 22}px;height:${isClosingAnchor ? 26 : 22}px;border-radius:9999px;background:${isClosingAnchor ? '#B45309' : this.strokeColor};color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);">${idx + 1}</div>`,
        iconSize: [isClosingAnchor ? 26 : 22, isClosingAnchor ? 26 : 22],
        iconAnchor: [isClosingAnchor ? 13 : 11, isClosingAnchor ? 13 : 11]
      });

      const marker = L.marker([pt.lat, pt.lng], { icon, draggable: true });
      marker.on('click', () => {
        if (this.drawMode() && idx === 0 && this.points().length >= 3) {
          this.finishDrawing();
        }
      });
      marker.on('dragend', () => {
        const next = marker.getLatLng();
        this.points.update((list) =>
          list.map((item, i) =>
            i === idx ? { lat: Number(next.lat.toFixed(6)), lng: Number(next.lng.toFixed(6)) } : item
          )
        );
        this.commitChange(false);
      });
      marker.addTo(this.drawLayer!);
    });

    if (fitBounds) {
      const bounds = L.latLngBounds(latLngs);
      if (bounds.isValid()) {
        this.map.fitBounds(bounds, { padding: [24, 24], maxZoom: 17 });
      }
    }
  }

  private buildGeoJson(pts: GeoPoint[]): string {
    const ring = pts.map((p) => [Number(p.lng.toFixed(6)), Number(p.lat.toFixed(6))]);
    ring.push(ring[0]);
    return JSON.stringify({
      type: 'Polygon',
      coordinates: [ring]
    });
  }

  private parsePolygonGeojson(raw: string | null | undefined): GeoPoint[] {
    if (!raw || !raw.trim()) return [];
    try {
      const obj = JSON.parse(raw) as {
        type?: string;
        coordinates?: unknown;
        geometry?: { type?: string; coordinates?: unknown };
      };
      const geom = obj.type === 'Feature' && obj.geometry ? obj.geometry : obj;
      if (geom.type !== 'Polygon' || !Array.isArray(geom.coordinates) || !Array.isArray(geom.coordinates[0])) {
        return [];
      }
      const ring = geom.coordinates[0] as unknown[];
      const parsed: GeoPoint[] = [];
      for (const coord of ring) {
        if (Array.isArray(coord) && coord.length >= 2) {
          const lng = Number(coord[0]);
          const lat = Number(coord[1]);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            parsed.push({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
          }
        }
      }
      if (parsed.length >= 2) {
        const first = parsed[0];
        const last = parsed[parsed.length - 1];
        if (Math.abs(first.lat - last.lat) < 1e-6 && Math.abs(first.lng - last.lng) < 1e-6) {
          parsed.pop();
        }
      }
      return parsed;
    } catch {
      return [];
    }
  }

  private computeCentroid(pts: GeoPoint[]): GeoPoint | null {
    if (pts.length === 0) return null;
    const sum = pts.reduce((acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }), { lat: 0, lng: 0 });
    return {
      lat: Number((sum.lat / pts.length).toFixed(6)),
      lng: Number((sum.lng / pts.length).toFixed(6))
    };
  }

  private calculateHectares(pts: GeoPoint[]): number {
    if (pts.length < 3) return 0;
    const radius = 6378137;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    let total = 0;

    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      total += toRad(p2.lng - p1.lng) * (2 + Math.sin(toRad(p1.lat)) + Math.sin(toRad(p2.lat)));
    }

    const areaSqMeters = Math.abs((total * radius * radius) / 2);
    return Number((areaSqMeters / 10000).toFixed(2));
  }

  private isValidCoord(v: number | null | undefined): boolean {
    return v !== null && v !== undefined && Number.isFinite(Number(v));
  }
}
