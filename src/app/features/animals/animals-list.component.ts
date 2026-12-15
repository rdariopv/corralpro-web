import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Animal, Paddock } from '../../core/models/api.models';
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
          <p class="text-sm text-solar-muted">Consulta individual, filtro por etapa o potrero y acceso al Kardex completo.</p>
        </div>
        <button type="button" (click)="showCreate.set(!showCreate())" class="ranch-btn-primary">
          {{ showCreate() ? 'Cerrar Formulario' : '+ Nuevo Animal' }}
        </button>
      </div>

      @if (showCreate()) {
        <form [formGroup]="createForm" (ngSubmit)="createAnimal()" class="ranch-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
            <label class="block text-xs font-bold uppercase mb-1">Etapa</label>
            <select formControlName="stage" class="ranch-input">
              <option value="MilkingCow">Vaca en Ordeño</option>
              <option value="DryCow">Vaca Seca</option>
              <option value="Heifer">Novilla</option>
              <option value="Calf">Ternera/o</option>
              <option value="Bull">Toro</option>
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
            <input type="number" step="0.1" formControlName="weightKg" class="ranch-input" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase mb-1">Potrero Inicial</label>
            <select formControlName="currentPaddockId" class="ranch-input">
              <option [ngValue]="null">Sin asignar</option>
              @for (p of paddocks(); track p.id) {
                <option [value]="p.id">{{ p.code }} — {{ p.name }}</option>
              }
            </select>
          </div>
          <div class="flex items-end">
            <button type="submit" [disabled]="createForm.invalid" class="ranch-btn-primary w-full">Guardar Animal</button>
          </div>
        </form>
      }

      <!-- Filters -->
      <div class="ranch-card grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          type="text"
          [(ngModel)]="search"
          (ngModelChange)="loadAnimals()"
          placeholder="Buscar por arete o nombre..."
          class="ranch-input" />
        <select [(ngModel)]="stageFilter" (ngModelChange)="loadAnimals()" class="ranch-input">
          <option value="">Todas las etapas</option>
          <option value="MilkingCow">Vaca en Ordeño</option>
          <option value="DryCow">Vaca Seca</option>
          <option value="Heifer">Novilla</option>
          <option value="Calf">Ternera/o</option>
          <option value="Bull">Toro</option>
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
            <tr class="border-b-[1.5px] border-solar-border bg-solar-bg text-xs uppercase text-solar-muted">
              <th class="p-3.5 font-bold">Arete</th>
              <th class="p-3.5 font-bold">Nombre / Raza</th>
              <th class="p-3.5 font-bold">Etapa</th>
              <th class="p-3.5 font-bold">Peso</th>
              <th class="p-3.5 font-bold">Estado</th>
              <th class="p-3.5 font-bold text-right">Kardex</th>
            </tr>
          </thead>
          <tbody>
            @for (animal of animals(); track animal.id) {
              <tr class="border-b border-solar-border hover:bg-solar-bg/60">
                <td class="p-3.5 font-extrabold tabular-nums">#{{ animal.earTag }}</td>
                <td class="p-3.5">
                  <div class="font-bold">{{ animal.name || 'Sin nombre' }}</div>
                  <div class="text-xs text-solar-muted">{{ animal.breed || 'Raza no especificada' }}</div>
                </td>
                <td class="p-3.5 text-sm font-semibold">{{ animal.stage }}</td>
                <td class="p-3.5 text-sm tabular-nums">{{ animal.weightKg ?? '—' }} kg</td>
                <td class="p-3.5">
                  <span class="px-2.5 py-1 rounded text-xs font-bold border"
                        [class.bg-solar-ranch]="animal.status === 'Active'"
                        [class.text-white]="animal.status === 'Active'"
                        [class.border-solar-ranch]="animal.status === 'Active'"
                        [class.bg-solar-danger-soft]="animal.status !== 'Active'"
                        [class.text-solar-danger]="animal.status !== 'Active'">
                    {{ animal.status }}
                  </span>
                </td>
                <td class="p-3.5 text-right">
                  <a [routerLink]="['/animals', animal.id, 'kardex']" class="ranch-btn-secondary min-h-[38px] px-3 py-1.5 text-sm">
                    Ver Kardex
                  </a>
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
  private readonly fb = inject(FormBuilder);

  readonly animals = signal<Animal[]>([]);
  readonly paddocks = signal<Paddock[]>([]);
  readonly showCreate = signal(false);

  search = '';
  stageFilter = '';
  paddockFilter = '';

  readonly createForm = this.fb.group({
    earTag: ['', Validators.required],
    name: [''],
    breed: [''],
    sex: ['F' as 'F' | 'M', Validators.required],
    weightKg: [null as number | null],
    stage: ['MilkingCow', Validators.required],
    currentPaddockId: [null as string | null]
  });

  ngOnInit(): void {
    this.api.listPaddocks().subscribe({ next: (p) => this.paddocks.set(p) });
    this.loadAnimals();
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

  createAnimal(): void {
    if (this.createForm.invalid) return;
    const raw = this.createForm.getRawValue();
    this.api.createAnimal({
      earTag: raw.earTag ?? '',
      name: raw.name || null,
      breed: raw.breed || null,
      sex: (raw.sex ?? 'F') as 'F' | 'M',
      weightKg: raw.weightKg,
      stage: raw.stage ?? 'MilkingCow',
      currentPaddockId: raw.currentPaddockId
    }).subscribe({
      next: () => {
        this.createForm.reset({ sex: 'F', stage: 'MilkingCow', currentPaddockId: null });
        this.showCreate.set(false);
        this.loadAnimals();
      }
    });
  }
}
