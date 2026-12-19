import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AdminFarmSummary,
  Animal,
  AnimalKardexResponse,
  AnimalTypeOption,
  BatchLoadAnimalsPayload,
  BatchLoadAnimalsResponse,
  ConfirmAdminPaymentPayload,
  ConfirmAdminPaymentResponse,
  CreateAnimalPayload,
  CreateAnimalTypePayload,
  CreateFarmEventPayload,
  CreateFarmRolePayload,
  CreateFarmUserPayload,
  CreateKardexEventPayload,
  CreatePaddockPayload,
  DashboardSummary,
  FarmAudit,
  FarmEvent,
  FarmRole,
  FarmUser,
  KardexTimelineItem,
  LatamCountry,
  MovePaddockPayload,
  MovePaddockResponse,
  Paddock,
  PaymentStatusResponse,
  SubscriptionPayment,
  SubscriptionStatusInfo,
  SuperAdminFarm,
  SuperAdminFarmFilter,
  SuperAdminOverview,
  SuperAdminPayment,
  SystemSettingItem,
  UpdateAnimalPayload,
  UpdateAnimalTypePayload,
  UpdateFarmLicenseStatusPayload,
  UpdateFarmRolePayload,
  UpdateFarmUserPayload,
  UpdatePaddockPayload,
  UpdateSystemSettingsPayload
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class CorralApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiBaseUrl;

  getDashboardSummary(date?: string): Observable<DashboardSummary> {
    let params = new HttpParams();
    if (date) params = params.set('date', date);
    return this.http.get<DashboardSummary>(`${this.base}/dashboard/summary`, { params });
  }

  listAnimals(filters?: { search?: string; stage?: string; paddockId?: string; status?: string }): Observable<Animal[]> {
    let params = new HttpParams();
    if (filters?.search) params = params.set('search', filters.search);
    if (filters?.stage) params = params.set('stage', filters.stage);
    if (filters?.paddockId) params = params.set('paddockId', filters.paddockId);
    if (filters?.status) params = params.set('status', filters.status);
    return this.http.get<Animal[]>(`${this.base}/animals`, { params });
  }

  createAnimal(payload: CreateAnimalPayload): Observable<Animal> {
    return this.http.post<Animal>(`${this.base}/animals`, payload);
  }

  updateAnimal(animalId: string, payload: UpdateAnimalPayload): Observable<Animal> {
    return this.http.put<Animal>(`${this.base}/animals/${animalId}`, payload);
  }

  batchLoadAnimals(payload: BatchLoadAnimalsPayload): Observable<BatchLoadAnimalsResponse> {
    return this.http.post<BatchLoadAnimalsResponse>(`${this.base}/animals/batch-load`, payload);
  }

  listAnimalTypes(includeInactive = false): Observable<AnimalTypeOption[]> {
    const params = includeInactive ? new HttpParams().set('includeInactive', 'true') : undefined;
    return this.http.get<AnimalTypeOption[]>(`${this.base}/animal-types`, { params });
  }

  createAnimalType(payload: CreateAnimalTypePayload): Observable<AnimalTypeOption> {
    return this.http.post<AnimalTypeOption>(`${this.base}/animal-types`, payload);
  }

  updateAnimalType(id: string, payload: UpdateAnimalTypePayload): Observable<AnimalTypeOption> {
    return this.http.put<AnimalTypeOption>(`${this.base}/animal-types/${id}`, payload);
  }

  deleteAnimalType(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/animal-types/${id}`);
  }

  getAnimalKardex(animalId: string): Observable<AnimalKardexResponse> {
    return this.http.get<AnimalKardexResponse>(`${this.base}/animals/${animalId}/kardex`);
  }

  addKardexEvent(animalId: string, payload: CreateKardexEventPayload): Observable<KardexTimelineItem> {
    return this.http.post<KardexTimelineItem>(`${this.base}/animals/${animalId}/kardex`, payload);
  }

  listPaddocks(): Observable<Paddock[]> {
    return this.http.get<Paddock[]>(`${this.base}/paddocks`);
  }

  createPaddock(payload: CreatePaddockPayload): Observable<Paddock> {
    return this.http.post<Paddock>(`${this.base}/paddocks`, payload);
  }

  updatePaddock(paddockId: string, payload: UpdatePaddockPayload): Observable<Paddock> {
    return this.http.put<Paddock>(`${this.base}/paddocks/${paddockId}`, payload);
  }

  movePaddock(paddockId: string, payload: MovePaddockPayload): Observable<MovePaddockResponse> {
    return this.http.post<MovePaddockResponse>(`${this.base}/paddocks/${paddockId}/move`, payload);
  }

  listAudits(): Observable<FarmAudit[]> {
    return this.http.get<FarmAudit[]>(`${this.base}/audits`);
  }

  getPaymentStatus(): Observable<PaymentStatusResponse> {
    return this.http.get<PaymentStatusResponse>(`${this.base}/payments/status`);
  }

  createQrIntent(planCode: 'MONTHLY_PRO' | 'ANNUAL_PRO'): Observable<SubscriptionPayment> {
    return this.http.post<SubscriptionPayment>(`${this.base}/payments/qr-intent`, { planCode });
  }

  uploadPaymentReceipt(paymentId: string, receiptUrl: string): Observable<SubscriptionPayment> {
    return this.http.post<SubscriptionPayment>(`${this.base}/payments/${paymentId}/receipt`, { receiptUrl });
  }

  approvePayment(paymentId: string): Observable<SubscriptionPayment> {
    return this.http.post<SubscriptionPayment>(`${this.base}/payments/${paymentId}/approve`, {});
  }

  listFarmEvents(filters?: { category?: string; search?: string }): Observable<FarmEvent[]> {
    let params = new HttpParams();
    if (filters?.category) params = params.set('category', filters.category);
    if (filters?.search) params = params.set('search', filters.search);
    return this.http.get<FarmEvent[]>(`${this.base}/farm-events`, { params });
  }

  createFarmEvent(payload: CreateFarmEventPayload): Observable<FarmEvent> {
    return this.http.post<FarmEvent>(`${this.base}/farm-events`, payload);
  }

  listUsers(): Observable<FarmUser[]> {
    return this.http.get<FarmUser[]>(`${this.base}/users`);
  }

  createUser(payload: CreateFarmUserPayload): Observable<FarmUser> {
    return this.http.post<FarmUser>(`${this.base}/users`, payload);
  }

  updateUser(userId: string, payload: UpdateFarmUserPayload): Observable<FarmUser> {
    return this.http.put<FarmUser>(`${this.base}/users/${userId}`, payload);
  }

  updateUserStatus(userId: string, isActive: boolean): Observable<FarmUser> {
    return this.http.patch<FarmUser>(`${this.base}/users/${userId}/status`, { isActive });
  }

  getLatamCountries(): Observable<LatamCountry[]> {
    return this.http.get<LatamCountry[]>(`${this.base}/catalogs/latam-countries`);
  }

  listFarmRoles(): Observable<FarmRole[]> {
    return this.http.get<FarmRole[]>(`${this.base}/farm-roles`);
  }

  createFarmRole(payload: CreateFarmRolePayload): Observable<FarmRole> {
    return this.http.post<FarmRole>(`${this.base}/farm-roles`, payload);
  }

  updateFarmRole(roleId: string, payload: UpdateFarmRolePayload): Observable<FarmRole> {
    return this.http.put<FarmRole>(`${this.base}/farm-roles/${roleId}`, payload);
  }

  deleteFarmRole(roleId: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/farm-roles/${roleId}`);
  }

  getSubscriptionStatus(): Observable<SubscriptionStatusInfo> {
    return this.http.get<SubscriptionStatusInfo>(`${this.base}/subscription/status`);
  }

  adminListFarms(adminKey: string): Observable<AdminFarmSummary[]> {
    return this.http.get<AdminFarmSummary[]>(`${this.base}/admin/farms`, {
      headers: { 'X-Admin-Key': adminKey }
    });
  }

  adminConfirmPayment(adminKey: string, payload: ConfirmAdminPaymentPayload): Observable<ConfirmAdminPaymentResponse> {
    return this.http.post<ConfirmAdminPaymentResponse>(`${this.base}/admin/payments/confirm`, payload, {
      headers: { 'X-Admin-Key': adminKey }
    });
  }

  private superAdminHeaders(adminKey: string): Record<string, string> {
    const trimmed = adminKey.trim();
    return trimmed ? { 'X-Admin-Key': trimmed } : {};
  }

  superAdminOverview(adminKey: string): Observable<SuperAdminOverview> {
    return this.http.get<SuperAdminOverview>(`${this.base}/superadmin/overview`, {
      headers: this.superAdminHeaders(adminKey)
    });
  }

  superAdminListFarms(
    adminKey: string,
    filter: SuperAdminFarmFilter = 'ALL',
    search = ''
  ): Observable<SuperAdminFarm[]> {
    let params = new HttpParams().set('filter', filter);
    if (search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<SuperAdminFarm[]>(`${this.base}/superadmin/farms`, {
      headers: this.superAdminHeaders(adminKey),
      params
    });
  }

  superAdminActivateFarm(
    adminKey: string,
    farmId: string,
    payload: ConfirmAdminPaymentPayload
  ): Observable<ConfirmAdminPaymentResponse> {
    return this.http.post<ConfirmAdminPaymentResponse>(`${this.base}/superadmin/farms/${farmId}/activate`, payload, {
      headers: this.superAdminHeaders(adminKey)
    });
  }

  superAdminUpdateFarmStatus(
    adminKey: string,
    farmId: string,
    payload: UpdateFarmLicenseStatusPayload
  ): Observable<SuperAdminFarm> {
    return this.http.post<SuperAdminFarm>(`${this.base}/superadmin/farms/${farmId}/status`, payload, {
      headers: this.superAdminHeaders(adminKey)
    });
  }

  superAdminListPayments(
    adminKey: string,
    farmId?: string,
    from?: string,
    to?: string
  ): Observable<SuperAdminPayment[]> {
    let params = new HttpParams();
    if (farmId) params = params.set('farmId', farmId);
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get<SuperAdminPayment[]>(`${this.base}/superadmin/payments`, {
      headers: this.superAdminHeaders(adminKey),
      params
    });
  }

  superAdminGetSettings(adminKey: string): Observable<SystemSettingItem[]> {
    return this.http.get<SystemSettingItem[]>(`${this.base}/superadmin/settings`, {
      headers: this.superAdminHeaders(adminKey)
    });
  }

  superAdminUpdateSettings(
    adminKey: string,
    payload: UpdateSystemSettingsPayload
  ): Observable<SystemSettingItem[]> {
    return this.http.put<SystemSettingItem[]>(`${this.base}/superadmin/settings`, payload, {
      headers: this.superAdminHeaders(adminKey)
    });
  }
}
