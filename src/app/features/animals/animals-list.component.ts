import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  ANIMAL_STAGE_OPTIONS,
  Animal,
  AnimalTypeOption,
  Paddock,
  ProductiveStatus
} from '../../core/models/api.models';
import { AuthService } from '../../core/services/auth.service';
import { CorralApiService } from '../../core/services/corral-api.service';

@Component({
  selector: 'app-animals-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-extrabold">Hato y Kardex Animal</h1>
          <p class="text-sm text-solar-muted">Registro individual, carga masiva por lotes, tipos de animales del inventario y Kardex completo.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          @if (isOwnerOrManager()) {
            <button type="button" (click)="showTypesManager.set(!showTypesManager())"
                    [class]="showTypesManager() ? 'ranch-btn-secondary border-ranch-secondary text-ranch-secondary' : 'ranch-btn-secondary'">
              {{ showTypesManager() ? 'Cerrar Tipos' : '+ Tipos de Animales' }}
            </button>
          }
          <button type="button" (click)="openMode('single')"
                  [class]="formMode() === 'single' && showCreate() ? 'ranch-btn-primary' : 'ranch-btn-secondary'">
            + Nuevo Animal
          </button>
          <button type="button" (click)="openMode('batch')"
                  [class]="formMode() === 'batch' && showCreate() ? 'ranch-btn-leather' : 'ranch-btn-secondary'">
            Carga por Lote
          </button>
        </div>
      </div>

      @if (showTypesManager() && isOwnerOrManager()) {
        <div class="ranch-card border-2 border-ranch-secondary space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-ranch-border pb-2">
            <div>
              <h2 class="text-lg font-extrabold text-ranch-secondary">Tipos de Animales de la Finca</h2>
              <p class="text-xs text-solar-muted">Registra categorías para el inventario (vaca, toro, torillo, ternero/a, vaquilla, tambera, ovejo o personalizados).</p>
            </div>
            <button type="button" (click)="showTypesManager.set(false)" class="text-xs font-bold text-solar-muted">Cerrar</button>
          </div>

          <form [formGroup]="typeForm" (ngSubmit)="createAnimalType()" class="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Nombre del Tipo *</label>
              <input type="text" formControlName="name" class="ranch-input" placeholder="Ej. Buey / Caprino / Caballo" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Categoría Base *</label>
              <select formControlName="defaultStage" class="ranch-input">
                @for (opt of stageOptions; track opt.value) {
                  <option [value]="opt.value">{{ opt.label }}</option>
                }
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase mb-1">Sexo Sugerido</label>
              <select formControlName="defaultSex" class="ranch-input">
                <option value="">Cualquiera (F / M)</option>
                <option value="F">Hembra (F)</option>
                <option value="M">Macho (M)</option>
              </select>
            </div>
            <button type="submit" [disabled]="typeForm.invalid || submitting()" class="ranch-btn-leather">
              Registrar Tipo
            </button>
          </form>

          <div class="flex flex-wrap gap-2">
            @for (t of animalTypes(); track t.id) {
              <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold"
                   [class.bg-ranch-primary-light]="t.isActive"
                   [class.border-ranch-primary]="t.isActive"
                   [class.text-ranch-primary]="t.isActive"
                   [class.bg-ranch-bg]="!t.isActive"
                   [class.border-ranch-border]="!t.isActive"
                   [class.text-solar-muted]="!t.isActive">
                <span>{{ t.name }}</span>
                <span class="text-[10px] opacity-75">({{ stageLabel(t.defaultStage) }})</span>
                <button type="button" (click)="toggleAnimalTypeActive(t)" class="underline text-[11px]">
                  {{ t.isActive ? 'Ocultar' : 'Activar' }}
                </button>
              </div>
            }
          </div>
        </div>
      }

      @if (feedbackMessage(); as msg) {
        <div class="ranch-card border-ranch-primary bg-ranch-primary-light text-ranch-primary font-bold flex items-center justify-between">
          <span>{{ msg }}</span>
          <button type="button" (click)="feedbackMessage.set(null)" class="text-xs underline">Ocultar</button>
        </div>
      }
      @if (errorMessage(); as err) {
        <div class="ranch-card border-ranch-danger bg-solar-danger-soft text-ranch-danger font-bold">
          {{ err }}
        </div>
      }

      @if (showCreate()) {
        <div class="ranch-card space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-ranch-border">
            <div class="flex gap-2">
              @if (editingAnimalId()) {
                <span class="px-3 py-1.5 rounded-lg bg-ranch-primary-light border border-ranch-primary text-ranch-primary text-sm font-extrabold">
                  Editando Animal #{{ createForm.controls.earTag.value }}
                </span>
              } @else {
                <button type="button" (click)="formMode.set('single')"
                        [class]="formMode() === 'single' ? 'ranch-btn-primary min-h-[40px] px-4 text-sm' : 'ranch-btn-secondary min-h-[40px] px-4 text-sm'">
                  Registro Individual
                </button>
                <button type="button" (click)="formMode.set('batch')"
                        [class]="formMode() === 'batch' ? 'ranch-btn-leather min-h-[40px] px-4 text-sm' : 'ranch-btn-secondary min-h-[40px] px-4 text-sm'">
                  Carga por Lote
                </button>
              }
            </div>
            <button type="button" (click)="closeForm()" class="text-sm font-bold text-solar-muted hover:text-ranch-ink">
              Cerrar formulario
            </button>
          </div>

          @if (formMode() === 'single') {
            <form [formGroup]="createForm" (ngSubmit)="saveAnimal()" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Arete / Chapeta *</label>
                <input type="text" formControlName="earTag" class="ranch-input" placeholder="104" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Nombre</label>
                <input type="text" formControlName="name" class="ranch-input" placeholder="Estrella" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Raza</label>
                <input type="text" formControlName="breed" class="ranch-input" placeholder="Holstein / Girolando" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase mb-1">Tipo de Animal</label>
                <select formControlName="animalTypeId" (ngModelChange)="onSingleTypeSelected($event)" class="ranch-input">
                  <option [ngValue]="null">Seleccionar del inventario...</option>
                  @for (t of activeAnimalTypes(); track t.id) {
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
                <label class="block text-xs font-bold uppercase mb-1">Sexo</label>
                <select formControlName="sex" class="ranch-input">
                  <option value="F">Hembra (F)</option>
                  <option value="M">Macho (M)</option>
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
              @if (editingAnimalId()) {
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Estado General</label>
                  <select formControlName="status" class="ranch-input">
                    <option value="Active">Activo</option>
                    <option value="Sold">Vendido</option>
                    <option value="Dead">Deceso</option>
                    <option value="Culled">Descarte</option>
                  </select>
                </div>
              }
              <div class="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
                @if (editingAnimalId()) {
                  <button type="button" (click)="closeForm()" class="ranch-btn-secondary">Cancelar</button>
                }
                <button type="submit" [disabled]="createForm.invalid || submitting()" class="ranch-btn-primary">
                  {{ submitting() ? 'Guardando...' : (editingAnimalId() ? 'Guardar Cambios' : 'Guardar Animal') }}
                </button>
              </div>
            </form>
          } @else {
            <form [formGroup]="batchForm" (ngSubmit)="submitBatchLoad()" class="space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Cantidad de Animales *</label>
                  <input type="number" min="1" max="500" formControlName="quantity" class="ranch-input tabular-nums" />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Prefijo de Arete *</label>
                  <input type="text" formControlName="tagPrefix" class="ranch-input uppercase" placeholder="VACA" />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Número Inicial *</label>
                  <input type="number" min="0" formControlName="startNumber" class="ranch-input tabular-nums" />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Raza</label>
                  <input type="text" formControlName="breed" class="ranch-input" placeholder="Girolando" />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Sexo *</label>
                  <select formControlName="gender" class="ranch-input">
                    <option value="FEMALE">Hembra</option>
                    <option value="MALE">Macho</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Tipo de Animal</label>
                  <select formControlName="animalTypeId" (ngModelChange)="onBatchTypeSelected($event)" class="ranch-input">
                    <option [ngValue]="null">Personalizado...</option>
                    @for (t of activeAnimalTypes(); track t.id) {
                      <option [value]="t.id">{{ t.name }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Categoría / Etapa *</label>
                  <select formControlName="groupType" class="ranch-input">
                    @for (opt of stageOptions; track opt.value) {
                      <option [value]="opt.value">{{ opt.label }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Estado Productivo *</label>
                  <select formControlName="productiveStatus" class="ranch-input">
                    <option value="MILKING">En ordeño</option>
                    <option value="DRY">Seca</option>
                    <option value="PREGNANT">Gestación</option>
                    <option value="GROWING">Recría / Engorde</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Edad Estimada (meses)</label>
                  <input type="number" min="0" formControlName="estimatedAgeMonths" class="ranch-input tabular-nums" />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Peso Promedio (kg)</label>
                  <input type="number" step="0.1" min="0" formControlName="averageWeightKg" class="ranch-input tabular-nums" />
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase mb-1">Potrero Destino</label>
                  <select formControlName="paddockId" class="ranch-input">
                    <option [ngValue]="null">Sin asignar</option>
                    @for (p of paddocks(); track p.id) {
                      <option [value]="p.id">{{ p.code }} — {{ p.name }}</option>
                    }
                  </select>
                </div>
              </div>

              <!-- Live Ear Tag Preview -->
              <div class="rounded-lg border-[1.5px] border-ranch-secondary bg-ranch-secondary-light p-3.5 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-xs font-extrabold uppercase text-ranch-secondary">Vista previa de aretes a generar</span>
                  <span class="text-xs font-bold text-ranch-ink tabular-nums">{{ batchPreview().total }} registros</span>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  @for (tag of batchPreview().sample; track tag) {
                    <span class="px-2.5 py-1 rounded bg-white border border-ranch-border text-xs font-extrabold tabular-nums">
                      {{ tag }}
                    </span>
                  }
                  @if (batchPreview().hasMore) {
                    <span class="px-2.5 py-1 text-xs font-bold text-ranch-secondary">... hasta {{ batchPreview().last }}</span>
                  }
                </div>
              </div>

              <div class="flex justify-end">
                <button type="submit" [disabled]="batchForm.invalid || submitting()" class="ranch-btn-leather">
                  {{ submitting() ? 'Generando lote...' : 'Registrar Lote Completo' }}
                </button>
              </div>
            </form>
          }
        </div>
      }

      <!-- Filters -->
      <div class="ranch-card grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          type="text"
          [(ngModel)]="search"
          (ngModelChange)="loadAnimals()"
          placeholder="Buscar por arete, nombre o lote..."
          class="ranch-input" />
        <select [(ngModel)]="stageFilter" (ngModelChange)="loadAnimals()" class="ranch-input">
          <option value="">Todos los tipos / etapas</option>
          @for (opt of stageOptions; track opt.value) {
            <option [value]="opt.value">{{ opt.label }}</option>
          }
        </select>
        <select [(ngModel)]="paddockFilter" (ngModelChange)="loadAnimals()" class="ranch-input">
          <option value="">Todos los potreros</option>
          @for (p of paddocks(); track p.id) {
            <option [value]="p.id">{{ p.code }} — {{ p.name }}</option>
          }
        </select>
        <button type="button" (click)="clearFilters()" class="ranch-btn-secondary">Limpiar Filtros</button>
      </div>

      <!-- Table -->
      <div class="ranch-card overflow-x-auto p-0">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b-[1.5px] border-ranch-border bg-ranch-bg text-xs uppercase text-solar-muted">
              <th class="p-3.5 font-bold">Arete / Lote</th>
              <th class="p-3.5 font-bold">Nombre / Raza</th>
              <th class="p-3.5 font-bold">Etapa / Productivo</th>
              <th class="p-3.5 font-bold">Peso</th>
              <th class="p-3.5 font-bold">Estado</th>
              <th class="p-3.5 font-bold text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            @for (animal of animals(); track animal.id) {
              <tr class="border-b border-ranch-border hover:bg-ranch-bg/60">
                <td class="p-3.5">
                  <div class="font-extrabold tabular-nums">#{{ animal.earTag }}</div>
                  @if (animal.batchCode) {
                    <div class="text-[11px] font-semibold text-ranch-secondary">Lote: {{ animal.batchCode }}</div>
                  }
                </td>
                <td class="p-3.5">
                  <div class="font-bold">{{ animal.name || 'Sin nombre' }}</div>
                  <div class="text-xs text-solar-muted">{{ animal.breed || 'Raza no especificada' }}</div>
                </td>
                <td class="p-3.5 text-sm">
                  <div class="font-semibold">{{ animal.animalTypeName || stageLabel(animal.stage) }}</div>
                  <div class="text-xs font-bold text-ranch-primary">{{ productiveLabel(animal.productiveStatus) }}</div>
                </td>
                <td class="p-3.5 text-sm tabular-nums">{{ animal.weightKg ?? '—' }} kg</td>
                <td class="p-3.5">
                  <span class="px-2.5 py-1 rounded text-xs font-bold border"
                        [class.bg-ranch-primary]="animal.isActive && animal.status === 'Active'"
                        [class.text-white]="animal.isActive && animal.status === 'Active'"
                        [class.border-ranch-primary]="animal.isActive && animal.status === 'Active'"
                        [class.bg-solar-danger-soft]="!animal.isActive || animal.status !== 'Active'"
                        [class.text-ranch-danger]="!animal.isActive || animal.status !== 'Active'">
                    {{ animal.isActive ? animal.status : 'Baja (' + animal.status + ')' }}
                  </span>
                </td>
                <td class="p-3.5 text-right">
                  <div class="inline-flex flex-wrap justify-end gap-2">
                    @if (isOwner()) {
                      <button type="button" (click)="startEdit(animal)" class="ranch-btn-leather min-h-[38px] px-3 py-1.5 text-sm">
                        Editar
                      </button>
                    }
                    <a [routerLink]="['/animals', animal.id, 'kardex']" class="ranch-btn-secondary min-h-[38px] px-3 py-1.5 text-sm">
                      Ver Kardex
                    </a>
                  </div>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="p-6 text-center text-solar-muted">No se encontraron animales con los filtros seleccionados.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class AnimalsListComponent implements OnInit {
  private readonly api = inject(CorralApiService);
  private readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);

  readonly stageOptions = ANIMAL_STAGE_OPTIONS;
  readonly animals = signal<Animal[]>([]);
  readonly paddocks = signal<Paddock[]>([]);
  readonly animalTypes = signal<AnimalTypeOption[]>([]);
  readonly activeAnimalTypes = computed(() => this.animalTypes().filter((t) => t.isActive));
  readonly isOwner = computed(() => this.authService.currentUser()?.role?.toUpperCase() === 'OWNER');
  readonly isOwnerOrManager = computed(() => {
    const role = this.authService.currentUser()?.role?.toUpperCase() ?? '';
    return role === 'OWNER' || role === 'MANAGER';
  });

  readonly showCreate = signal(false);
  readonly showTypesManager = signal(false);
  readonly editingAnimalId = signal<string | null>(null);
  readonly formMode = signal<'single' | 'batch'>('single');
  readonly submitting = signal(false);
  readonly feedbackMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  search = '';
  stageFilter = '';
  paddockFilter = '';

  readonly createForm = this.fb.group({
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

  readonly batchForm = this.fb.group({
    quantity: [10, [Validators.required, Validators.min(1), Validators.max(500)]],
    tagPrefix: ['VACA', Validators.required],
    startNumber: [1, [Validators.required, Validators.min(0)]],
    gender: ['FEMALE' as 'FEMALE' | 'MALE', Validators.required],
    animalTypeId: [null as string | null],
    groupType: ['MilkingCow', Validators.required],
    productiveStatus: ['MILKING' as ProductiveStatus, Validators.required],
    breed: ['Girolando'],
    estimatedAgeMonths: [30, [Validators.required, Validators.min(0)]],
    averageWeightKg: [450 as number | null],
    paddockId: [null as string | null]
  });

  readonly typeForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    defaultStage: ['Cow', Validators.required],
    defaultSex: ['']
  });

  readonly batchPreviewTrigger = signal(0);

  readonly batchPreview = computed(() => {
    this.batchPreviewTrigger();
    const raw = this.batchForm.getRawValue();
    const qty = Math.max(0, Math.min(500, Number(raw.quantity ?? 0)));
    const start = Math.max(0, Number(raw.startNumber ?? 1));
    const prefix = (raw.tagPrefix || 'VACA').trim().toUpperCase() || 'VACA';

    const formatTag = (n: number) => `${prefix}-${String(n).padStart(3, '0')}`;
    const sampleCount = Math.min(qty, 6);
    const sample = Array.from({ length: sampleCount }, (_, i) => formatTag(start + i));
    const last = qty > 0 ? formatTag(start + qty - 1) : '';
    return { total: qty, sample, hasMore: qty > sampleCount, last };
  });

  ngOnInit(): void {
    this.batchForm.valueChanges.subscribe(() => this.batchPreviewTrigger.update((v) => v + 1));
    this.api.listPaddocks().subscribe({ next: (p) => this.paddocks.set(p) });
    this.loadAnimalTypes();
    this.loadAnimals();
  }

  loadAnimalTypes(): void {
    this.api.listAnimalTypes(true).subscribe({
      next: (list) => this.animalTypes.set(list)
    });
  }

  onSingleTypeSelected(typeId: string | null): void {
    const selected = this.animalTypes().find((t) => t.id === typeId);
    if (!selected) return;
    this.createForm.patchValue({
      stage: selected.defaultStage,
      ...(selected.defaultSex ? { sex: selected.defaultSex as 'F' | 'M' } : {})
    });
  }

  onBatchTypeSelected(typeId: string | null): void {
    const selected = this.animalTypes().find((t) => t.id === typeId);
    if (!selected) return;
    this.batchForm.patchValue({
      groupType: selected.defaultStage,
      ...(selected.defaultSex ? { gender: selected.defaultSex === 'M' ? 'MALE' : 'FEMALE' } : {})
    });
  }

  createAnimalType(): void {
    if (this.typeForm.invalid || !this.isOwnerOrManager()) return;
    this.submitting.set(true);
    this.errorMessage.set(null);
    const raw = this.typeForm.getRawValue();
    this.api.createAnimalType({
      name: raw.name.trim(),
      defaultStage: raw.defaultStage,
      defaultSex: raw.defaultSex ? (raw.defaultSex as 'F' | 'M') : null
    }).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.typeForm.reset({ name: '', defaultStage: 'Cow', defaultSex: '' });
        this.feedbackMessage.set(`Tipo de animal "${created.name}" registrado para el inventario.`);
        this.loadAnimalTypes();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.title || 'No se pudo registrar el tipo de animal.');
      }
    });
  }

  toggleAnimalTypeActive(typeItem: AnimalTypeOption): void {
    if (!this.isOwnerOrManager()) return;
    this.api.updateAnimalType(typeItem.id, {
      name: typeItem.name,
      defaultStage: typeItem.defaultStage,
      defaultSex: (typeItem.defaultSex as 'F' | 'M' | null) ?? null,
      isActive: !typeItem.isActive
    }).subscribe({
      next: () => this.loadAnimalTypes()
    });
  }

  stageLabel(stage: string): string {
    return this.stageOptions.find((o) => o.value === stage)?.label ?? stage;
  }

  openMode(mode: 'single' | 'batch'): void {
    if (this.showCreate() && this.formMode() === mode && !this.editingAnimalId()) {
      this.showCreate.set(false);
      return;
    }
    this.editingAnimalId.set(null);
    this.createForm.reset({
      earTag: '',
      name: '',
      breed: '',
      sex: 'F',
      birthDate: '',
      weightKg: null,
      animalTypeId: null,
      stage: 'MilkingCow',
      productiveStatus: 'MILKING',
      currentPaddockId: null,
      status: 'Active'
    });
    this.formMode.set(mode);
    this.showCreate.set(true);
    this.errorMessage.set(null);
  }

  startEdit(animal: Animal): void {
    if (!this.isOwner()) return;
    this.editingAnimalId.set(animal.id);
    this.formMode.set('single');
    this.showCreate.set(true);
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);
    this.createForm.reset({
      earTag: animal.earTag,
      name: animal.name ?? '',
      breed: animal.breed ?? '',
      sex: (animal.sex === 'M' ? 'M' : 'F') as 'F' | 'M',
      birthDate: animal.birthDate ?? '',
      weightKg: animal.weightKg,
      animalTypeId: animal.animalTypeId ?? null,
      stage: animal.stage,
      productiveStatus: (animal.productiveStatus || 'MILKING') as ProductiveStatus,
      currentPaddockId: animal.currentPaddockId,
      status: animal.status || 'Active'
    });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  closeForm(): void {
    this.showCreate.set(false);
    this.editingAnimalId.set(null);
  }

  loadAnimals(): void {
    this.api.listAnimals({
      search: this.search || undefined,
      stage: this.stageFilter || undefined,
      paddockId: this.paddockFilter || undefined
    }).subscribe({ next: (list) => this.animals.set(list) });
  }

  clearFilters(): void {
    this.search = '';
    this.stageFilter = '';
    this.paddockFilter = '';
    this.loadAnimals();
  }

  productiveLabel(status: string): string {
    switch (status) {
      case 'MILKING': return 'En ordeño';
      case 'DRY': return 'Seca';
      case 'PREGNANT': return 'Gestación';
      case 'GROWING': return 'Recría / Engorde';
      default: return status;
    }
  }

  saveAnimal(): void {
    if (this.createForm.invalid) return;
    this.submitting.set(true);
    this.errorMessage.set(null);
    const raw = this.createForm.getRawValue();
    const editingId = this.editingAnimalId();

    const basePayload = {
      earTag: (raw.earTag ?? '').trim(),
      name: raw.name?.trim() || null,
      breed: raw.breed?.trim() || null,
      sex: (raw.sex ?? 'F') as 'F' | 'M',
      birthDate: raw.birthDate || null,
      weightKg: raw.weightKg,
      animalTypeId: raw.animalTypeId || null,
      stage: raw.stage ?? 'MilkingCow',
      productiveStatus: (raw.productiveStatus ?? 'MILKING') as ProductiveStatus,
      currentPaddockId: raw.currentPaddockId
    };

    const req$ = editingId
      ? this.api.updateAnimal(editingId, {
          ...basePayload,
          status: raw.status || 'Active',
          isActive: (raw.status || 'Active') === 'Active'
        })
      : this.api.createAnimal(basePayload);

    req$.subscribe({
      next: (saved) => {
        this.submitting.set(false);
        this.closeForm();
        this.feedbackMessage.set(
          editingId
            ? `Animal #${saved.earTag} actualizado correctamente.`
            : `Animal #${saved.earTag} registrado correctamente.`
        );
        this.loadAnimals();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.title || err?.error?.message || 'No se pudo guardar el animal.');
      }
    });
  }

  submitBatchLoad(): void {
    if (this.batchForm.invalid) return;
    this.submitting.set(true);
    this.errorMessage.set(null);
    const raw = this.batchForm.getRawValue();
    this.api.batchLoadAnimals({
      quantity: Number(raw.quantity ?? 1),
      tagPrefix: (raw.tagPrefix ?? 'VACA').trim().toUpperCase(),
      startNumber: Number(raw.startNumber ?? 1),
      gender: (raw.gender ?? 'FEMALE') as 'FEMALE' | 'MALE',
      animalTypeId: raw.animalTypeId || null,
      groupType: raw.groupType ?? 'MilkingCow',
      productiveStatus: (raw.productiveStatus ?? 'MILKING') as ProductiveStatus,
      breed: raw.breed || null,
      estimatedAgeMonths: Number(raw.estimatedAgeMonths ?? 0),
      averageWeightKg: raw.averageWeightKg ?? null,
      paddockId: raw.paddockId
    }).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.showCreate.set(false);
        this.feedbackMessage.set(`Lote ${res.batchCode}: ${res.createdCount} animales creados correctamente.`);
        this.loadAnimals();
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Error al registrar el lote de animales.');
      }
    });
  }
}
