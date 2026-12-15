import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AnimalKardexResponse } from '../../core/models/api.models';
import { CorralApiService } from '../../core/services/corral-api.service';

@Component({
  selector: 'app-animal-kardex',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="space-y-6">
      <div class="flex items-center justify-between gap-3">
        <a routerLink="/animals" class="ranch-btn-secondary min-h-[40px] px-3 text-sm">← Volver al Hato</a>
        <button type="button" (click)="showForm.set(!showForm())" class="ranch-btn-primary">
          {{ showForm() ? 'Cerrar' : '+ Registrar Evento Kardex' }}
        </button>
      </div>

      @if (kardex(); as data) {
        <div class="ranch-card grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <p class="text-xs font-bold uppercase text-solar-muted">Arete / Identidad</p>
            <p class="text-3xl font-extrabold tabular-nums text-solar-ranch">#{{ data.animal.earTag }}</p>
            <p class="font-bold">{{ data.animal.name || 'Sin nombre' }}</p>
          </div>
          <div>
            <p class="text-xs font-bold uppercase text-solar-muted">Raza / Sexo</p>
            <p class="font-bold mt-1">{{ data.animal.breed || 'N/D' }} ({{ data.animal.sex }})</p>
            <p class="text-sm text-solar-muted">Etapa: {{ data.animal.stage }}</p>
          </div>
          <div>
            <p class="text-xs font-bold uppercase text-solar-muted">Peso Actual</p>
            <p class="text-2xl font-extrabold tabular-nums mt-1">{{ data.animal.weightKg ?? '—' }} kg</p>
          </div>
          <div>
            <p class="text-xs font-bold uppercase text-solar-muted">Centro de Costo ERP</p>
            <p class="font-bold mt-1">{{ data.animal.costCenterCode }}</p>
            <p class="text-sm text-solar-muted">Estado: {{ data.animal.status }}</p>
          </div>
        </div>

        @if (showForm()) {
          <form [formGroup]="eventForm" (ngSubmit)="addEvent()" class="ranch-card grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Tipo Evento</label>
              <select formControlName="eventType" class="ranch-input">
                <option value="Weight">Pesaje</option>
                <option value="Vaccine">Vacuna</option>
                <option value="Treatment">Tratamiento</option>
                <option value="Calving">Parto</option>
                <option value="DryOff">Secado</option>
                <option value="Sale">Venta</option>
                <option value="Death">Mortalidad</option>
                <option value="Note">Nota</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Título *</label>
              <input type="text" formControlName="title" class="ranch-input" placeholder="Vacuna Fiebre Aftosa" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Costo Asociado</label>
              <input type="number" step="0.01" formControlName="costAmount" class="ranch-input" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Valor / Cantidad</label>
              <input type="number" step="0.01" formControlName="quantityValue" class="ranch-input" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Unidad</label>
              <input type="text" formControlName="unit" class="ranch-input" placeholder="kg / ml / dosis" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">URL Foto Evidencia</label>
              <input type="url" formControlName="photoUrl" class="ranch-input" placeholder="https://..." />
            </div>
            <div class="md:col-span-3">
              <label class="block text-xs font-bold uppercase mb-1">Observaciones</label>
              <input type="text" formControlName="description" class="ranch-input" />
            </div>
            <div class="md:col-span-3">
              <button type="submit" [disabled]="eventForm.invalid" class="ranch-btn-primary">Guardar en Kardex</button>
            </div>
          </form>
        }

        <div class="ranch-card space-y-4">
          <h2 class="text-lg font-extrabold">Línea de Tiempo Unificada ({{ data.timeline.length }})</h2>
          <div class="space-y-3">
            @for (item of data.timeline; track item.id) {
              <div class="border-l-4 border-solar-ranch pl-4 py-2 bg-solar-bg/60 rounded-r-lg pr-3">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-solar-surface border border-solar-border text-xs font-bold">
                      {{ item.sourceType }} · {{ item.eventType }}
                    </span>
                    <span class="font-extrabold">{{ item.title }}</span>
                  </div>
                  <span class="text-xs text-solar-muted tabular-nums">{{ item.occurredAt | date:'short' }}</span>
                </div>
                @if (item.description) {
                  <p class="text-sm text-solar-ink mt-1">{{ item.description }}</p>
                }
                <div class="flex flex-wrap gap-4 text-xs font-semibold text-solar-muted mt-1.5 tabular-nums">
                  @if (item.quantityValue !== null) {
                    <span>Cantidad: {{ item.quantityValue }} {{ item.unit }}</span>
                  }
                  @if (item.costAmount > 0) {
                    <span>Costo: {{ item.costAmount | number:'1.0-2' }}</span>
                  }
                  @if (item.photoUrl) {
                    <a [href]="item.photoUrl" target="_blank" rel="noopener" class="text-solar-ranch underline">Ver foto adjunta</a>
                  }
                </div>
              </div>
            } @empty {
              <p class="text-sm text-solar-muted">Este animal aún no registra movimientos, ordeños ni eventos sanitarios.</p>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class AnimalKardexComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(CorralApiService);
  private readonly fb = inject(FormBuilder);

  readonly kardex = signal<AnimalKardexResponse | null>(null);
  readonly showForm = signal(false);

  readonly eventForm = this.fb.nonNullable.group({
    eventType: ['Vaccine', Validators.required],
    title: ['', Validators.required],
    description: [''],
    quantityValue: [null as number | null],
    unit: [''],
    costAmount: [0],
    photoUrl: ['']
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.api.getAnimalKardex(id).subscribe({ next: (res) => this.kardex.set(res) });
  }

  addEvent(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id || this.eventForm.invalid) return;
    const raw = this.eventForm.getRawValue();
    this.api.addKardexEvent(id, {
      eventType: raw.eventType,
      title: raw.title,
      description: raw.description || null,
      quantityValue: raw.quantityValue,
      unit: raw.unit || null,
      costAmount: Number(raw.costAmount) || 0,
      photoUrl: raw.photoUrl || null
    }).subscribe({
      next: () => {
        this.showForm.set(false);
        this.eventForm.reset({ eventType: 'Vaccine', costAmount: 0 });
        this.load();
      }
    });
  }
}
