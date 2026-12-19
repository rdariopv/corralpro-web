import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  ANIMAL_STAGE_OPTIONS,
  AnimalKardexResponse,
  AnimalTypeOption,
  Paddock,
  ProductiveStatus
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CorralApiService } from '../../core/services/corral-api.service';

@Component({
  selector: 'app-animal-kardex',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <a routerLink="/animals" class="ranch-btn-secondary min-h-[40px] px-3 text-sm">← Volver al Hato</a>
        <div class="flex flex-wrap gap-2">
          @if (isOwner()) {
            <button type="button" (click)="toggleEdit()" class="ranch-btn-leather">
              {{ showEdit() ? 'Cerrar Edición' : 'Editar Ficha' }}
            </button>
          }
          <button type="button" (click)="showForm.set(!showForm())" class="ranch-btn-primary">
            {{ showForm() ? 'Cerrar' : '+ Registrar Evento Kardex' }}
          </button>
        </div>
      </div>

      @if (editMsg(); as msg) {
        <div class="ranch-card border-ranch-primary bg-ranch-primary-light text-ranch-primary font-bold">{{ msg }}</div>
      }
      @if (editErr(); as err) {
        <div class="ranch-card border-ranch-danger bg-solar-danger-soft text-ranch-danger font-bold">{{ err }}</div>
      }

      @if (showEdit()) {
        <form [formGroup]="editForm" (ngSubmit)="saveEdit()" class="ranch-card border-2 border-ranch-secondary grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Arete *</label>
            <input type="text" formControlName="earTag" class="ranch-input" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Nombre</label>
            <input type="text" formControlName="name" class="ranch-input" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Raza</label>
            <input type="text" formControlName="breed" class="ranch-input" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Sexo</label>
            <select formControlName="sex" class="ranch-input">
              <option value="F">Hembra (F)</option>
              <option value="M">Macho (M)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Tipo de Animal</label>
            <select formControlName="animalTypeId" (ngModelChange)="onTypeSelected($event)" class="ranch-input">
              <option [ngValue]="null">Sin especificar</option>
              @for (t of animalTypes(); track t.id) {
                <option [value]="t.id">{{ t.name }}</option>
              }
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Categoría / Etapa</label>
            <select formControlName="stage" class="ranch-input">
              @for (opt of stageOptions; track opt.value) {
                <option [value]="opt.value">{{ opt.label }}</option>
              }
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Estado Productivo</label>
            <select formControlName="productiveStatus" class="ranch-input">
              <option value="MILKING">En ordeño</option>
              <option value="DRY">Seca</option>
              <option value="PREGNANT">Gestación</option>
              <option value="GROWING">Recría / Engorde</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Peso (kg)</label>
            <input type="number" step="0.1" min="0" formControlName="weightKg" class="ranch-input" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Potrero</label>
            <select formControlName="currentPaddockId" class="ranch-input">
              <option [ngValue]="null">Sin asignar</option>
              @for (p of paddocks(); track p.id) {
                <option [value]="p.id">{{ p.code }} — {{ p.name }}</option>
              }
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Fecha Nacimiento</label>
            <input type="date" formControlName="birthDate" class="ranch-input" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Estado General</label>
            <select formControlName="status" class="ranch-input">
              <option value="Active">Activo</option>
              <option value="Sold">Vendido</option>
              <option value="Dead">Deceso</option>
              <option value="Culled">Descarte</option>
            </select>
          </div>
          <div class="sm:col-span-2 md:col-span-4 flex justify-end gap-2">
            <button type="button" (click)="showEdit.set(false)" class="ranch-btn-secondary">Cancelar</button>
            <button type="submit" [disabled]="editForm.invalid" class="ranch-btn-primary">Guardar Cambios</button>
          </div>
        </form>
      }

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
  private readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly stageOptions = ANIMAL_STAGE_OPTIONS;
  readonly kardex = signal<AnimalKardexResponse | null>(null);
  readonly paddocks = signal<Paddock[]>([]);
  readonly animalTypes = signal<AnimalTypeOption[]>([]);
  readonly isOwner = computed(() => this.authService.currentUser()?.role?.toUpperCase() === 'OWNER');
  readonly showForm = signal(false);
  readonly showEdit = signal(false);
  readonly editMsg = signal<string | null>(null);
  readonly editErr = signal<string | null>(null);

  readonly editForm = this.fb.group({
    earTag: ['', Validators.required],
    name: [''],
    breed: [''],
    sex: ['F' as 'F' | 'M', Validators.required],
    birthDate: [''],
    weightKg: [null as number | null],
    animalTypeId: [null as string | null],
    stage: ['MilkingCow', Validators.required],
    productiveStatus: ['MILKING' as ProductiveStatus, Validators.required],
    currentPaddockId: [null as string | null],
    status: ['Active', Validators.required]
  });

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
    this.api.listPaddocks().subscribe({ next: (p) => this.paddocks.set(p) });
    this.api.listAnimalTypes().subscribe({ next: (t) => this.animalTypes.set(t) });
    this.load();
  }

  onTypeSelected(typeId: string | null): void {
    const selected = this.animalTypes().find((t) => t.id === typeId);
    if (!selected) return;
    this.editForm.patchValue({
      stage: selected.defaultStage,
      ...(selected.defaultSex ? { sex: selected.defaultSex as 'F' | 'M' } : {})
    });
  }

  load(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.api.getAnimalKardex(id).subscribe({
      next: (res) => {
        this.kardex.set(res);
        const a = res.animal;
        this.editForm.reset({
          earTag: a.earTag,
          name: a.name ?? '',
          breed: a.breed ?? '',
          sex: (a.sex === 'M' ? 'M' : 'F') as 'F' | 'M',
          birthDate: a.birthDate ?? '',
          weightKg: a.weightKg,
          animalTypeId: a.animalTypeId ?? null,
          stage: a.stage,
          productiveStatus: (a.productiveStatus || 'MILKING') as ProductiveStatus,
          currentPaddockId: a.currentPaddockId,
          status: a.status || 'Active'
        });
      }
    });
  }

  toggleEdit(): void {
    if (!this.isOwner()) return;
    this.showEdit.update((v) => !v);
    this.editErr.set(null);
  }

  saveEdit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id || this.editForm.invalid || !this.isOwner()) return;
    this.editErr.set(null);
    const raw = this.editForm.getRawValue();
    this.api.updateAnimal(id, {
      earTag: (raw.earTag ?? '').trim(),
      name: raw.name?.trim() || null,
      breed: raw.breed?.trim() || null,
      sex: (raw.sex ?? 'F') as 'F' | 'M',
      birthDate: raw.birthDate || null,
      weightKg: raw.weightKg,
      animalTypeId: raw.animalTypeId || null,
      stage: raw.stage ?? 'MilkingCow',
      productiveStatus: (raw.productiveStatus ?? 'MILKING') as ProductiveStatus,
      currentPaddockId: raw.currentPaddockId,
      status: raw.status || 'Active',
      isActive: (raw.status || 'Active') === 'Active'
    }).subscribe({
      next: (updated) => {
        this.showEdit.set(false);
        this.editMsg.set(`Ficha de #${updated.earTag} actualizada.`);
        this.load();
      },
      error: (err) => {
        this.editErr.set(err?.error?.title || err?.error?.message || 'No se pudo actualizar el animal.');
      }
    });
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
