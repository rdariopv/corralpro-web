import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import * as L from 'leaflet';
import { Animal, FarmEvent, FarmEventCategory, Paddock } from '../../core/models/api.models';
import { CorralApiService } from '../../core/services/corral-api.service';

@Component({
  selector: 'app-farm-events',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold">Bitácora del Predio</h1>
          <p class="text-sm text-solar-muted">Línea de tiempo de pariciones, decesos, enfermedades, infraestructura y novedades con GPS y foto.</p>
        </div>
        <button type="button" (click)="showForm.set(!showForm())" class="ranch-btn-primary">
          {{ showForm() ? 'Cerrar Registro' : '+ Reportar Novedad' }}
        </button>
      </div>

      @if (feedback(); as msg) {
        <div class="ranch-card border-ranch-primary bg-ranch-primary-light text-ranch-primary font-bold">
          {{ msg }}
        </div>
      }
      @if (errorMsg(); as err) {
        <div class="ranch-card border-ranch-danger bg-solar-danger-soft text-ranch-danger font-bold">
          {{ err }}
        </div>
      }

      @if (showForm()) {
        <form [formGroup]="eventForm" (ngSubmit)="submitEvent()" class="ranch-card space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Categoría *</label>
              <select formControlName="eventCategory" class="ranch-input">
                <option value="BIRTH">Parición (BIRTH)</option>
                <option value="DEATH">Deceso (DEATH)</option>
                <option value="SICKNESS">Enfermedad (SICKNESS)</option>
                <option value="INFRASTRUCTURE">Infraestructura / Cerca / Agua</option>
                <option value="GENERAL">Novedad General</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Título *</label>
              <input type="text" formControlName="title" class="ranch-input" placeholder="Ej. Parto normal en potrero norte" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Animal Relacionado</label>
              <select formControlName="animalId" class="ranch-input">
                <option [ngValue]="null">Sin animal específico</option>
                @for (a of animals(); track a.id) {
                  <option [value]="a.id">#{{ a.earTag }} {{ a.name || '' }}</option>
                }
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Potrero</label>
              <select formControlName="paddockId" class="ranch-input">
                <option [ngValue]="null">Sin potrero específico</option>
                @for (p of paddocks(); track p.id) {
                  <option [value]="p.id">{{ p.code }} — {{ p.name }}</option>
                }
              </select>
            </div>
            @if (eventForm.controls.eventCategory.value === 'BIRTH') {
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Sexo de la Cría</label>
                <select formControlName="calfGender" class="ranch-input">
                  <option [ngValue]="null">Sin especificar</option>
                  <option value="FEMALE">Hembra</option>
                  <option value="MALE">Macho</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Arete de Cría (opcional)</label>
                <input type="text" formControlName="calfTagNumber" class="ranch-input" placeholder="CRIA-001" />
              </div>
            }
            <div>
              <label class="block text-xs font-bold uppercase mb-1">URL Fotografía Evidencia</label>
              <input type="url" formControlName="photoUrl" class="ranch-input" placeholder="https://..." />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold uppercase mb-1">Notas / Causa / Observaciones</label>
            <textarea formControlName="notes" rows="2" class="ranch-input" placeholder="Detalle del hallazgo, causa de baja o acción realizada..."></textarea>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3">
            <button type="button" (click)="captureGps()" class="ranch-btn-secondary min-h-[40px] text-sm">
              {{ gpsLabel() }}
            </button>
            <button type="submit" [disabled]="eventForm.invalid || saving()" class="ranch-btn-primary">
              {{ saving() ? 'Guardando...' : 'Guardar en Bitácora' }}
            </button>
          </div>
        </form>
      }

      <!-- Category Filters -->
      <div class="ranch-card flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2">
          @for (cat of categories; track cat.value) {
            <button
              type="button"
              (click)="selectCategory(cat.value)"
              [class]="selectedCategory() === cat.value
                ? 'px-3.5 py-2 rounded-lg bg-ranch-primary text-white font-bold text-sm'
                : 'px-3.5 py-2 rounded-lg bg-ranch-bg border border-ranch-border text-ranch-ink font-semibold text-sm hover:bg-ranch-secondary-light'">
              {{ cat.label }}
            </button>
          }
        </div>
        <div class="w-full lg:w-72">
          <input
            type="text"
            [(ngModel)]="search"
            (ngModelChange)="loadEvents()"
            placeholder="Buscar título, nota o arete..."
            class="ranch-input" />
        </div>
      </div>

      <!-- Timeline -->
      <div class="space-y-4 relative before:hidden md:before:block md:before:absolute md:before:left-6 md:before:top-2 md:before:bottom-2 md:before:w-[2px] md:before:bg-ranch-border">
        @for (evt of events(); track evt.id) {
          <div class="md:pl-14 relative">
            <span
              class="hidden md:flex absolute left-4 top-6 w-4 h-4 rounded-full border-2 border-white shadow"
              [class]="categoryDotClass(evt.eventCategory)">
            </span>

            <div class="ranch-card space-y-3">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="px-2.5 py-0.5 rounded text-xs font-extrabold border" [class]="categoryBadgeClass(evt.eventCategory)">
                      {{ categoryLabel(evt.eventCategory) }}
                    </span>
                    @if (evt.animalEarTag) {
                      <span class="px-2 py-0.5 rounded bg-ranch-secondary-light text-ranch-secondary text-xs font-bold tabular-nums">
                        Arete #{{ evt.animalEarTag }}
                      </span>
                    }
                    @if (evt.paddockCode) {
                      <span class="px-2 py-0.5 rounded bg-ranch-primary-light text-ranch-primary text-xs font-bold">
                        Potrero {{ evt.paddockCode }}
                      </span>
                    }
                  </div>
                  <h2 class="text-lg font-extrabold">{{ evt.title }}</h2>
                </div>
                <span class="text-xs font-semibold text-solar-muted tabular-nums">
                  {{ evt.recordedAt | date:'medium' }}
                </span>
              </div>

              @if (evt.notes) {
                <p class="text-sm bg-ranch-bg border border-ranch-border rounded-lg p-3">{{ evt.notes }}</p>
              }

              @if (evt.eventCategory === 'BIRTH' && (evt.calfGender || evt.calfTagNumber)) {
                <div class="text-xs font-bold text-ranch-primary flex flex-wrap gap-3">
                  @if (evt.calfGender) {
                    <span>Cría: {{ evt.calfGender === 'M' || evt.calfGender === 'MALE' ? 'Macho' : 'Hembra' }}</span>
                  }
                  @if (evt.calfTagNumber) {
                    <span class="tabular-nums">Arete cría: #{{ evt.calfTagNumber }}</span>
                  }
                </div>
              }

              @if (evt.photoUrl) {
                <a [href]="evt.photoUrl" target="_blank" rel="noopener" class="block max-w-xs rounded-lg overflow-hidden border border-ranch-border">
                  <img [src]="evt.photoUrl" alt="Evidencia de bitácora" class="w-full h-36 object-cover" />
                </a>
              }

              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-ranch-border text-xs">
                <span class="text-solar-muted tabular-nums">
                  GPS: {{ evt.gpsLat ?? 'N/D' }}, {{ evt.gpsLng ?? 'N/D' }}
                </span>
                @if (evt.gpsLat !== null && evt.gpsLng !== null) {
                  <button type="button" (click)="openPinModal(evt)" class="font-bold text-ranch-primary underline">
                    Ver pin GPS en mapa
                  </button>
                }
              </div>
            </div>
          </div>
        } @empty {
          <div class="ranch-card text-center text-solar-muted">
            No hay eventos registrados en la bitácora para este filtro.
          </div>
        }
      </div>

      @if (selectedPin(); as pinEvt) {
        <div class="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div class="ranch-card max-w-xl w-full space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-lg font-extrabold">Ubicación GPS — {{ pinEvt.title }}</h3>
              <button type="button" (click)="closePinModal()" class="ranch-btn-secondary min-h-[38px] px-3 text-sm">Cerrar</button>
            </div>
            <div id="farm-event-gps-map" class="w-full h-72 rounded-lg border border-ranch-border"></div>
          </div>
        </div>
      }
    </div>
  `
})
export class FarmEventsComponent implements OnInit, OnDestroy {
  private readonly api = inject(CorralApiService);
  private readonly fb = inject(FormBuilder);

  readonly events = signal<FarmEvent[]>([]);
  readonly animals = signal<Animal[]>([]);
  readonly paddocks = signal<Paddock[]>([]);
  readonly selectedCategory = signal<string>('');
  readonly showForm = signal(false);
  readonly saving = signal(false);
  readonly feedback = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly selectedPin = signal<FarmEvent | null>(null);
  readonly gpsLabel = signal('Adjuntar GPS actual');
  private pinMap?: L.Map;

  search = '';

  readonly categories = [
    { value: '', label: 'Todas' },
    { value: 'BIRTH', label: 'Pariciones' },
    { value: 'DEATH', label: 'Decesos' },
    { value: 'SICKNESS', label: 'Enfermedades' },
    { value: 'INFRASTRUCTURE', label: 'Infraestructura' },
    { value: 'GENERAL', label: 'General' }
  ];

  readonly eventForm = this.fb.group({
    eventCategory: ['BIRTH' as FarmEventCategory, Validators.required],
    title: ['', Validators.required],
    animalId: [null as string | null],
    paddockId: [null as string | null],
    calfGender: [null as string | null],
    calfTagNumber: [''],
    photoUrl: [''],
    notes: [''],
    gpsLat: [null as number | null],
    gpsLng: [null as number | null]
  });

  ngOnInit(): void {
    this.api.listAnimals().subscribe({ next: (a) => this.animals.set(a) });
    this.api.listPaddocks().subscribe({ next: (p) => this.paddocks.set(p) });
    this.loadEvents();
  }

  ngOnDestroy(): void {
    this.pinMap?.remove();
  }

  selectCategory(cat: string): void {
    this.selectedCategory.set(cat);
    this.loadEvents();
  }

  loadEvents(): void {
    this.api.listFarmEvents({
      category: this.selectedCategory() || undefined,
      search: this.search || undefined
    }).subscribe({
      next: (list) => this.events.set(list)
    });
  }

  captureGps(): void {
    if (!navigator.geolocation) {
      this.gpsLabel.set('GPS no disponible');
      return;
    }
    this.gpsLabel.set('Obteniendo GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.eventForm.patchValue({
          gpsLat: Number(pos.coords.latitude.toFixed(6)),
          gpsLng: Number(pos.coords.longitude.toFixed(6))
        });
        this.gpsLabel.set(`GPS listo (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
      },
      () => this.gpsLabel.set('No se pudo leer GPS'),
      { timeout: 3500 }
    );
  }

  submitEvent(): void {
    if (this.eventForm.invalid) return;
    this.saving.set(true);
    this.errorMsg.set(null);
    const raw = this.eventForm.getRawValue();
    this.api.createFarmEvent({
      eventCategory: (raw.eventCategory ?? 'GENERAL') as FarmEventCategory,
      title: raw.title ?? '',
      animalId: raw.animalId,
      paddockId: raw.paddockId,
      calfGender: raw.calfGender,
      calfTagNumber: raw.calfTagNumber || null,
      photoUrl: raw.photoUrl || null,
      notes: raw.notes || null,
      gpsLat: raw.gpsLat,
      gpsLng: raw.gpsLng
    }).subscribe({
      next: (created) => {
        this.saving.set(false);
        this.showForm.set(false);
        this.eventForm.reset({ eventCategory: 'BIRTH', animalId: null, paddockId: null, calfGender: null });
        this.gpsLabel.set('Adjuntar GPS actual');
        this.feedback.set(`Novedad "${created.title}" registrada en Bitácora.`);
        this.loadEvents();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err?.error?.message || 'Error al guardar la novedad.');
      }
    });
  }

  categoryLabel(cat: string): string {
    switch (cat) {
      case 'BIRTH': return 'Parición';
      case 'DEATH': return 'Deceso';
      case 'SICKNESS': return 'Enfermedad';
      case 'INFRASTRUCTURE': return 'Infraestructura';
      default: return 'General';
    }
  }

  categoryDotClass(cat: string): string {
    switch (cat) {
      case 'BIRTH': return 'bg-ranch-primary';
      case 'DEATH': return 'bg-ranch-danger';
      case 'SICKNESS': return 'bg-ranch-secondary';
      default: return 'bg-ranch-ink';
    }
  }

  categoryBadgeClass(cat: string): string {
    switch (cat) {
      case 'BIRTH': return 'bg-ranch-primary-light text-ranch-primary border-ranch-primary';
      case 'DEATH': return 'bg-solar-danger-soft text-ranch-danger border-ranch-danger';
      case 'SICKNESS': return 'bg-ranch-secondary-light text-ranch-secondary border-ranch-secondary';
      default: return 'bg-ranch-bg text-ranch-ink border-ranch-border';
    }
  }

  openPinModal(evt: FarmEvent): void {
    this.selectedPin.set(evt);
    setTimeout(() => {
      if (evt.gpsLat === null || evt.gpsLng === null) return;
      this.pinMap?.remove();
      this.pinMap = L.map('farm-event-gps-map').setView([evt.gpsLat, evt.gpsLng], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap'
      }).addTo(this.pinMap);
      L.circleMarker([evt.gpsLat, evt.gpsLng], {
        radius: 10,
        color: '#2D5A27',
        fillColor: '#2D5A27',
        fillOpacity: 0.75
      }).addTo(this.pinMap).bindPopup(evt.title).openPopup();
    }, 50);
  }

  closePinModal(): void {
    this.pinMap?.remove();
    this.pinMap = undefined;
    this.selectedPin.set(null);
  }
}
