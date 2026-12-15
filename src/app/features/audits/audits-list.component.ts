import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import * as L from 'leaflet';
import { FarmAudit } from '../../core/models/api.models';
import { CorralApiService } from '../../core/services/corral-api.service';

@Component({
  selector: 'app-audits-list',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold">Auditorías de Finca y Evidencias</h1>
          <p class="text-sm text-solar-muted">Inspecciones sincronizadas desde corral con checklist, fotografías y coordenadas GPS.</p>
        </div>
        <button type="button" (click)="load()" class="ranch-btn-secondary">Actualizar</button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        @for (audit of audits(); track audit.id) {
          <div class="ranch-card space-y-4">
            <div class="flex items-start justify-between gap-2">
              <div>
                <span class="text-xs font-bold uppercase text-solar-muted">{{ audit.auditedAt | date:'medium' }}</span>
                <h2 class="text-lg font-extrabold">{{ audit.auditType }}</h2>
              </div>
              <div class="text-right">
                <span class="text-2xl font-extrabold tabular-nums text-solar-ranch">{{ audit.scorePercent | number:'1.0-1' }}%</span>
                <p class="text-xs font-bold text-solar-muted">{{ audit.status }}</p>
              </div>
            </div>

            @if (audit.findingsSummary) {
              <p class="text-sm bg-solar-bg border border-solar-border rounded-lg p-3">{{ audit.findingsSummary }}</p>
            }

            @if (parsePhotos(audit.photoUrlsJson); as photos) {
              @if (photos.length > 0) {
                <div class="space-y-1.5">
                  <p class="text-xs font-bold uppercase text-solar-muted">Evidencia Fotográfica ({{ photos.length }})</p>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    @for (url of photos; track url) {
                      <a [href]="url" target="_blank" rel="noopener" class="block rounded-lg overflow-hidden border border-solar-border">
                        <img [src]="url" alt="Evidencia auditoría" class="w-full h-24 object-cover" />
                      </a>
                    }
                  </div>
                </div>
              }
            }

            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-solar-border text-xs">
              <span class="font-semibold text-solar-muted tabular-nums">
                GPS: {{ audit.latitude ?? 'N/D' }}, {{ audit.longitude ?? 'N/D' }}
              </span>
              @if (audit.latitude !== null && audit.longitude !== null) {
                <button type="button" (click)="showGpsPin(audit)" class="font-bold text-solar-ranch underline">
                  Ver pin GPS en mapa
                </button>
              }
            </div>
          </div>
        } @empty {
          <div class="ranch-card lg:col-span-2 text-center text-solar-muted">
            No existen auditorías registradas todavía. Captúralas offline desde la app móvil de corral.
          </div>
        }
      </div>

      @if (selectedAudit(); as active) {
        <div class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div class="ranch-card max-w-xl w-full space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-lg font-extrabold">Ubicación GPS — {{ active.auditType }}</h3>
              <button type="button" (click)="closePinModal()" class="ranch-btn-secondary min-h-[38px] px-3 text-sm">Cerrar</button>
            </div>
            <div id="audit-gps-map" class="w-full h-72 rounded-lg border border-solar-border"></div>
          </div>
        </div>
      }
    </div>
  `
})
export class AuditsListComponent implements OnInit, OnDestroy {
  private readonly api = inject(CorralApiService);

  readonly audits = signal<FarmAudit[]>([]);
  readonly selectedAudit = signal<FarmAudit | null>(null);
  private pinMap?: L.Map;

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.pinMap?.remove();
  }

  load(): void {
    this.api.listAudits().subscribe({ next: (list) => this.audits.set(list) });
  }

  parsePhotos(json: string): string[] {
    try {
      const parsed = JSON.parse(json);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }

  showGpsPin(audit: FarmAudit): void {
    this.selectedAudit.set(audit);
    setTimeout(() => {
      if (audit.latitude === null || audit.longitude === null) return;
      this.pinMap?.remove();
      this.pinMap = L.map('audit-gps-map').setView([audit.latitude, audit.longitude], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(this.pinMap);
      L.circleMarker([audit.latitude, audit.longitude], {
        radius: 10,
        color: '#1F5E3B',
        fillColor: '#1F5E3B',
        fillOpacity: 0.7
      }).addTo(this.pinMap).bindPopup(`${audit.auditType} (${audit.scorePercent}%)`).openPopup();
    }, 50);
  }

  closePinModal(): void {
    this.pinMap?.remove();
    this.pinMap = undefined;
    this.selectedAudit.set(null);
  }
}
