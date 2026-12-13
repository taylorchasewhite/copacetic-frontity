const BASE = '/jobs';

export function apiUrl(path: string): string {
  return `${BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  isAdmin: boolean;
}

export type JobCadence = 'Hourly' | 'Daily' | 'Weekly' | 'Manual';
export type JobRunStatus = 'Idle' | 'Running' | 'Succeeded' | 'Changed' | 'Failed';
export type DayOfWeekName =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

export interface JobSchedule {
  isEnabled: boolean;
  cadence: JobCadence;
  dayOfWeek?: DayOfWeekName | null;
  hourLocal: number;
  timeZoneId: string;
  cronExpression?: string | null;
}

export interface JobRunSummary {
  runId?: string | null;
  startedAt: string;
  completedAt?: string | null;
  status: JobRunStatus;
  summary?: string | null;
  hasChanges: boolean;
  errorMessage?: string | null;
}

export interface ScheduledJobDescriptor {
  id: string;
  appKey: string;
  appName: string;
  name: string;
  description: string;
  category: string;
  appUrl?: string | null;
  canEditSchedule: boolean;
  canTriggerNow: boolean;
  schedule: JobSchedule;
  nextRunAt?: string | null;
  lastRun?: JobRunSummary | null;
  recentRuns: JobRunSummary[];
}

export interface FederatedSourceStatus {
  appKey: string;
  appName: string;
  appUrl: string;
  isConfigured: boolean;
  isReachable: boolean;
  jobCount: number;
  errorMessage?: string | null;
}

export interface JobsOverviewResponse {
  generatedAt: string;
  jobs: ScheduledJobDescriptor[];
  sources: FederatedSourceStatus[];
}

export interface UpdateJobScheduleRequest {
  isEnabled: boolean;
  cadence: JobCadence;
  dayOfWeek?: DayOfWeekName | null;
  hourLocal: number;
  timeZoneId: string;
}

export interface TriggerJobResponse {
  accepted: boolean;
  runId?: string | null;
  message?: string | null;
  run?: JobRunSummary | null;
}

export interface PropertyChangeEvent {
  id: string;
  category: string;
  severity: string;
  title: string;
  previousValue?: string | null;
  currentValue?: string | null;
  sourceUrl?: string | null;
  detectedAt: string;
  emailedAt?: string | null;
}

export interface PropertyWatchSnapshotState {
  auditor?: {
    ownerName?: string | null;
    ownerAddress?: string | null;
    mailAddress?: string | null;
    previousOwner?: string | null;
    conveyanceNumber?: string | null;
    instrumentType?: string | null;
    saleAmount?: number | null;
    marketTotalValue2025?: number | null;
    marketTotalValue2026?: number | null;
    delinquentTaxes?: number | null;
    foreclosureFlag?: string | null;
    latestTransferDate?: string | null;
    latestTransferOwner?: string | null;
  } | null;
  permits: Array<{
    permitNumber: string;
    appliedDate?: string | null;
    permitType?: string | null;
    workClass?: string | null;
    status?: string | null;
    description?: string | null;
    estimatedCost?: string | null;
    companyName?: string | null;
  }>;
  codeEnforcement: Array<{
    caseNumber: string;
    enteredDate?: string | null;
    lastUpdated?: string | null;
    category?: string | null;
    subType?: string | null;
    status?: string | null;
    statusClass?: string | null;
    agency?: string | null;
    url?: string | null;
  }>;
  serviceRequests: Array<{
    srNumber: string;
    dateCreated?: string | null;
    typeDesc?: string | null;
    status?: string | null;
    lastUpdated?: string | null;
  }>;
  recorderInstruments: Array<{
    instrumentNumber: string;
    recordDate?: string | null;
    docType?: string | null;
    bookPage?: string | null;
    directName?: string | null;
    indirectName?: string | null;
  }>;
  planningProjects: Array<{
    key: string;
    title?: string | null;
    status?: string | null;
    source?: string | null;
  }>;
  zoning?: {
    zoningCode?: string | null;
    ordinanceNumber?: string | null;
    landUseClass?: string | null;
    acreageDeed?: number | null;
    hillsideOverlay?: string | null;
    historicDistrict?: string | null;
    urbanDesignDistrict?: string | null;
  } | null;
}

export interface PropertyWatchSummary {
  id: string;
  slug: string;
  jobId: string;
  displayName: string;
  address: string;
  parcelId: string;
  watchedEntityName?: string | null;
  alertEmail?: string | null;
  isActive: boolean;
  lastCheckedAt?: string | null;
  lastChangedAt?: string | null;
  latestSnapshot?: PropertyWatchSnapshotState | null;
  latestWarnings?: string | null;
  recentChanges: PropertyChangeEvent[];
  emailAlertsConfigured?: boolean;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text || res.statusText}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const jobsApi = {
  getMe: () => request<CurrentUser>('/api/auth/me'),
  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),
  getOverview: () => request<JobsOverviewResponse>('/api/jobs'),
  updateSchedule: (appKey: string, jobId: string, payload: UpdateJobScheduleRequest) =>
    request<ScheduledJobDescriptor>(
      `/api/jobs/${encodeURIComponent(appKey)}/${encodeURIComponent(jobId)}/schedule`,
      { method: 'PUT', body: JSON.stringify(payload) },
    ),
  triggerJob: (appKey: string, jobId: string) =>
    request<TriggerJobResponse>(
      `/api/jobs/${encodeURIComponent(appKey)}/${encodeURIComponent(jobId)}/run`,
      { method: 'POST' },
    ),
  getWatches: () => request<PropertyWatchSummary[]>('/api/watches'),
  runWatchCheck: (slug: string) =>
    request<JobRunSummary>(`/api/watches/${encodeURIComponent(slug)}/check`, { method: 'POST' }),
};
