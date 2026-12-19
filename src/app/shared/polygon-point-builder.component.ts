import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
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
    <div class="rounded-xl border-[1.5px] border-ranch-border bg-ranch-bg p-3.5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="text-sm font-extrabold text-ranch-ink">{{ title }}</p>
          <p class="text-xs text-solar-muted">
            Haz clic en el mapa o ingresa coordenadas uno a uno (3 o más puntos cierran el polígono; puedes arrastrar vértices).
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
        </div>
      </div>

      <!-- Map -->
      <div #mapEl class="w-full h-[260px] rounded-lg border border-ranch-border z-0"></div>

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

  @Output() readonly polygonChange = new EventEmitter<PolygonBuilderOutput>();

  readonly points = signal<GeoPoint[]>([]);
  readonly approxHectares = signal(0);
  readonly gpsHint = signal<string | null>(null);

  manualLat: number | null = null;
  manualLng: number | null = null;

  private map?: L.Map;
  private refLayer?: L.LayerGroup;
  private drawLayer?: L.LayerGroup;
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

    this.map.on('click', (ev: L.LeafletMouseEvent) => {
      this.appendPoint(ev.latlng.lat, ev.latlng.lng, false);
    });

    this.syncInitialPoints();
    this.renderReference();
    this.renderShape(true);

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
    this.commitChange(false);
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
      const icon = L.divIcon({
        className: 'ranch-vertex-pin',
        html: `<div style="width:22px;height:22px;border-radius:9999px;background:${this.strokeColor};color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);">${idx + 1}</div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      });

      const marker = L.marker([pt.lat, pt.lng], { icon, draggable: true });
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
