export interface LatamCountry {
  code: string;
  name: string;
  phoneDialCode: string;
  phonePlaceholder: string;
  phoneRegex?: string | null;
  defaultTimeZone: string;
  currencyCode: string;
}

export interface FarmBranding {
  id: string;
  name: string;
  nickname: string;
  logoUrl: string | null;
  subscriptionStatus: 'Trial' | 'Active' | 'Expired' | 'Suspended' | string;
  trialEndsAt: string;
  countryCode: string;
  timeZone: string;
  phone: string | null;
  corralLat: number | null;
  corralLng: number | null;
  allowedRadiusMeters: number;
  polygonGeojson?: string | null;
}

export interface AuthUser {
  id: string;
  fullName: string;
  role: string;
  farmRoleId?: string | null;
  farmRoleCode?: string | null;
  farmRoleName?: string | null;
  permissions?: Record<string, boolean>;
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
  countryCode: string;
  phone?: string | null;
  corralLat?: number | null;
  corralLng?: number | null;
  allowedRadiusMeters?: number;
  polygonGeojson?: string | null;
}

export interface UpdateFarmBrandingPayload {
  name: string;
  nickname: string;
  logoUrl: string | null;
  countryCode?: string;
  timeZone?: string;
  phone?: string | null;
  corralLat?: number | null;
  corralLng?: number | null;
  allowedRadiusMeters?: number;
  polygonGeojson?: string | null;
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

export interface AnimalTypeOption {
  id: string;
  code: string;
  name: string;
  defaultStage: string;
  defaultSex: 'F' | 'M' | string | null;
  isSystemDefault: boolean;
  isActive: boolean;
  updatedAt: string;
}

export interface CreateAnimalTypePayload {
  name: string;
  defaultStage: string;
  defaultSex?: 'F' | 'M' | null;
  code?: string | null;
}

export interface UpdateAnimalTypePayload {
  name: string;
  defaultStage: string;
  defaultSex?: 'F' | 'M' | null;
  isActive: boolean;
}

export const ANIMAL_STAGE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'Cow', label: 'Vaca' },
  { value: 'MilkingCow', label: 'Tambera (En Ordeño)' },
  { value: 'DryCow', label: 'Vaca Seca' },
  { value: 'Heifer', label: 'Vaquilla / Novilla' },
  { value: 'Calf', label: 'Ternero/a' },
  { value: 'Bull', label: 'Toro' },
  { value: 'YoungBull', label: 'Torillo' },
  { value: 'Sheep', label: 'Ovejo' }
];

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
  animalTypeId?: string | null;
  animalTypeName?: string | null;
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
  animalTypeId?: string | null;
}

export interface UpdateAnimalPayload extends CreateAnimalPayload {
  status?: 'Active' | 'Sold' | 'Dead' | 'Culled' | string;
  isActive?: boolean;
  photoUrl?: string | null;
}

export interface BatchLoadAnimalsPayload {
  quantity: number;
  tagPrefix: string;
  startNumber: number;
  gender: 'FEMALE' | 'MALE';
  groupType: string;
  productiveStatus: ProductiveStatus;
  breed?: string | null;
  estimatedAgeMonths: number;
  averageWeightKg?: number | null;
  paddockId?: string | null;
  costCenterCode?: string | null;
  animalTypeId?: string | null;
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

export interface UpdatePaddockPayload extends CreatePaddockPayload {
  status?: 'Resting' | 'Occupied' | 'Renovating' | string;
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

export interface SubscriptionStatusInfo {
  isLocked: boolean;
  status: 'TRIAL' | 'ACTIVE' | 'LOCKED' | string;
  isVerified: boolean;
  planType: string;
  verifiedUntil: string | null;
  whatsappUrl: string;
}

export interface AdminFarmSummary {
  id: string;
  name: string;
  nickname: string;
  countryCode: string;
  phone: string | null;
  planStatus: string;
  planType: string;
  subscriptionEndDate: string | null;
  isLocked: boolean;
  isVerified: boolean;
  whatsappUrl: string;
  createdAt: string;
}

export interface ConfirmAdminPaymentPayload {
  farmId: string;
  amountBob: number;
  months: number;
  paymentMethod: string;
  qrCodeRef?: string | null;
  notes?: string | null;
  planType?: string;
}

export interface ConfirmAdminPaymentResponse {
  farm: AdminFarmSummary;
  payment: SubscriptionPayment;
}

export type SuperAdminFarmFilter = 'ALL' | 'ACTIVE' | 'EXPIRING_SOON' | 'TRIAL' | 'LOCKED';

export interface SuperAdminOverview {
  totalFarms: number;
  trialCount: number;
  activeCount: number;
  lockedCount: number;
  expiringSoonCount: number;
  monthRevenueBob: number;
  expiringWarningDays: number;
  defaultPlanPriceBob: number;
}

export interface SuperAdminFarm {
  id: string;
  name: string;
  nickname: string;
  ownerName: string;
  countryCode: string;
  phone: string | null;
  planStatus: string;
  planType: string;
  trialEndDate: string;
  subscriptionEndDate: string | null;
  animalsCount: number;
  usersCount: number;
  daysRemaining: number;
  isExpiringSoon: boolean;
  isLocked: boolean;
  isVerified: boolean;
  lastPaymentAmount: number | null;
  lastPaymentDate: string | null;
  lastPaymentMethod: string | null;
  whatsappUrl: string;
  renewalWhatsappUrl: string;
  createdAt: string;
}

export interface UpdateFarmLicenseStatusPayload {
  action: 'LOCK' | 'EXTEND';
  extendDays?: number | null;
  reason?: string | null;
}

export interface SuperAdminPayment {
  id: string;
  farmId: string;
  farmName: string;
  farmNickname: string;
  planCode: string;
  amount: number;
  currencyCode: string;
  paymentMethod: string;
  referenceCode: string;
  status: string;
  paidAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  notes: string | null;
  approvedBy: string | null;
  createdAt: string;
}

export interface SystemSettingItem {
  key: string;
  value: string;
  valueType: 'STRING' | 'INT' | 'DECIMAL' | 'BOOL' | 'JSON' | string;
  description: string;
  updatedAt: string;
  updatedBy: string | null;
}

export interface UpdateSystemSettingsPayload {
  settings: Array<{ key: string; value: string }>;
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
  farmRoleId?: string | null;
  farmRoleCode?: string | null;
  farmRoleName?: string | null;
}

export interface CreateFarmUserPayload {
  fullName: string;
  email: string;
  phone?: string | null;
  password: string;
  role: FarmUserRole;
  farmRoleId?: string | null;
}

export interface UpdateFarmUserPayload {
  fullName: string;
  phone?: string | null;
  role: FarmUserRole;
  isActive: boolean;
  farmRoleId?: string | null;
}

export interface FarmRole {
  id: string;
  code: string;
  name: string;
  description: string | null;
  permissions: Record<string, boolean>;
  isSystemDefault: boolean;
  isActive: boolean;
  updatedAt: string;
}

export interface CreateFarmRolePayload {
  code: string;
  name: string;
  description?: string | null;
  permissions: Record<string, boolean>;
}

export interface UpdateFarmRolePayload {
  name: string;
  description?: string | null;
  permissions: Record<string, boolean>;
  isActive: boolean;
}

export const FARM_PERMISSION_ITEMS: Array<{ key: string; label: string }> = [
  { key: 'can_manage_farm', label: 'Configurar finca y ubicación' },
  { key: 'can_manage_users', label: 'Gestionar empleados y roles' },
  { key: 'can_manage_animals', label: 'Administrar hato y lotes' },
  { key: 'can_record_milk', label: 'Registrar ordeños' },
  { key: 'can_record_feed', label: 'Registrar alimentación / raciones' },
  { key: 'can_move_paddock', label: 'Mover potreros y rotaciones' },
  { key: 'can_record_events', label: 'Reportar novedades (Bitácora)' },
  { key: 'can_view_reports', label: 'Ver reportes e indicadores' },
  { key: 'can_manage_billing', label: 'Gestionar suscripción y pagos QR' }
];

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
