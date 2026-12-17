export interface FarmBranding {
  id: string;
  name: string;
  nickname: string;
  logoUrl: string | null;
  subscriptionStatus: 'Trial' | 'Active' | 'Expired' | 'Suspended' | string;
  trialEndsAt: string;
}

export interface AuthUser {
  id: string;
  fullName: string;
  role: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
  farm: FarmBranding;
}

export interface RegisterFarmPayload {
  farmName: string;
  nickname: string;
  ownerName: string;
  email: string;
  password: string;
  currencyCode: string;
  timezone: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface DashboardAlert {
  type: string;
  animalEarTag: string;
  message: string;
}

export interface WorkerTracking {
  workerId: string;
  fullName: string;
  role: string;
  milkingCount: number;
  litersMilked: number;
  eventsRecordedCount: number;
  movementsCount: number;
}

export interface DashboardSummary {
  farm: FarmBranding;
  trialDaysRemaining: number;
  subscriptionStatus: string;
  todayLiters: number;
  milkingCowsCount: number;
  avgLitersPerCow: number;
  activeAnimalsCount: number;
  paddocksReadyCount: number;
  paddocksOccupiedCount: number;
  recentAuditsAverageScore: number;
  alerts: DashboardAlert[];
  workerTrackings?: WorkerTracking[];
}

export type ProductiveStatus = 'MILKING' | 'DRY' | 'PREGNANT' | 'GROWING';

export interface Animal {
  id: string;
  currentPaddockId: string | null;
  earTag: string;
  name: string | null;
  breed: string | null;
  sex: 'F' | 'M' | string;
  birthDate: string | null;
  weightKg: number | null;
  stage: string;
  productiveStatus: ProductiveStatus | string;
  batchCode: string | null;
  birthCount: number;
  lastBirthDate: string | null;
  isActive: boolean;
  status: string;
  costCenterCode: string;
  photoUrl: string | null;
  updatedAt: string;
}

export interface CreateAnimalPayload {
  earTag: string;
  name?: string | null;
  breed?: string | null;
  sex: 'F' | 'M';
  birthDate?: string | null;
  weightKg?: number | null;
  stage: string;
  productiveStatus?: ProductiveStatus;
  currentPaddockId?: string | null;
  costCenterCode?: string | null;
}

export interface BatchLoadAnimalsPayload {
  quantity: number;
  tagPrefix: string;
  startNumber: number;
  gender: 'FEMALE' | 'MALE';
  groupType: 'MILK_COW' | 'DRY_COW' | 'CALF' | 'HEIFER' | 'BULL';
  productiveStatus: ProductiveStatus;
  breed?: string | null;
  estimatedAgeMonths: number;
  averageWeightKg?: number | null;
  paddockId?: string | null;
  costCenterCode?: string | null;
}

export interface BatchLoadAnimalsResponse {
  batchCode: string;
  createdCount: number;
  animals: Animal[];
}

export interface KardexTimelineItem {
  id: string;
  sourceType: string;
  eventType: string;
  title: string;
  description: string | null;
  quantityValue: number | null;
  unit: string | null;
  costAmount: number;
  photoUrl: string | null;
  occurredAt: string;
}

export interface AnimalKardexResponse {
  animal: Animal;
  timeline: KardexTimelineItem[];
}

export interface CreateKardexEventPayload {
  eventType: string;
  title: string;
  description?: string | null;
  quantityValue?: number | null;
  unit?: string | null;
  costAmount: number;
  photoUrl?: string | null;
}

export interface Paddock {
  id: string;
  code: string;
  name: string;
  areaHectares: number;
  forageType: string | null;
  targetRestDays: number;
  restDaysCurrent: number;
  status: 'Resting' | 'Occupied' | 'Renovating' | string;
  costCenterCode: string;
  polygonGeojson: string | null;
  lastEntryAt: string | null;
  lastExitAt: string | null;
}

export interface CreatePaddockPayload {
  code: string;
  name: string;
  areaHectares: number;
  forageType?: string | null;
  targetRestDays: number;
  costCenterCode?: string | null;
  polygonGeojson?: string | null;
}

export interface MovePaddockPayload {
  animalId?: string | null;
  movementType: 'Entry' | 'Exit';
  headCount: number;
  forageKgSqm?: number | null;
  notes?: string | null;
}

export interface MovePaddockResponse {
  movementId: string;
  paddockId: string;
  movementType: string;
  restDaysAchieved: number | null;
  earlyEntryWarning: boolean;
  paddockStatus: string;
}

export interface FarmAudit {
  id: string;
  paddockId: string | null;
  auditType: string;
  scorePercent: number;
  status: string;
  findingsSummary: string | null;
  checklistJson: string;
  photoUrlsJson: string;
  latitude: number | null;
  longitude: number | null;
  auditedAt: string;
}

export interface SubscriptionPayment {
  id: string;
  planCode: string;
  amount: number;
  currencyCode: string;
  referenceCode: string;
  qrPayload: string;
  receiptUrl: string | null;
  status: string;
  paidAt: string | null;
  createdAt: string;
}

export interface PaymentStatusResponse {
  subscriptionStatus: string;
  trialEndsAt: string;
  trialDaysRemaining: number;
  subscriptionExpiresAt: string | null;
  payments: SubscriptionPayment[];
}

export type FarmEventCategory = 'BIRTH' | 'DEATH' | 'SICKNESS' | 'INFRASTRUCTURE' | 'GENERAL';

export interface FarmEvent {
  id: string;
  workerId: string;
  animalId: string | null;
  animalEarTag: string | null;
  paddockId: string | null;
  paddockCode: string | null;
  eventCategory: FarmEventCategory | string;
  title: string;
  notes: string | null;
  calfGender: string | null;
  calfTagNumber: string | null;
  photoUrl: string | null;
  recordedAt: string;
  gpsLat: number | null;
  gpsLng: number | null;
  createdAt: string;
}

export type FarmUserRole = 'Owner' | 'Manager' | 'Milker' | 'Veterinarian' | 'Auditor';

export interface FarmUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: FarmUserRole | string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateFarmUserPayload {
  fullName: string;
  email: string;
  phone?: string | null;
  password: string;
  role: FarmUserRole;
}

export interface UpdateFarmUserPayload {
  fullName: string;
  phone?: string | null;
  role: FarmUserRole;
  isActive: boolean;
}

export interface CreateFarmEventPayload {
  animalId?: string | null;
  paddockId?: string | null;
  eventCategory: FarmEventCategory;
  title: string;
  notes?: string | null;
  calfGender?: string | null;
  calfTagNumber?: string | null;
  photoUrl?: string | null;
  recordedAt?: string | null;
  gpsLat?: number | null;
  gpsLng?: number | null;
}
