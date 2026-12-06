const BASE = '/spend';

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

export type ProviderCategory = 'AI' | 'Cloud' | 'Hosting' | 'Domains' | 'Other';
export type ProviderSyncMode = 'Api' | 'Hybrid' | 'Manual';
export type SpendSource = 'ApiSync' | 'Recurring' | 'Manual';
export type InvoiceStatus = 'Paid' | 'Open' | 'Credit' | 'Void';
export type BillingCadence = 'Monthly' | 'Annual';

export interface ProviderSeries {
  providerKey: string;
  displayName: string;
  colorHex: string;
  values: number[];
}

export interface ProviderBreakdown {
  id: string;
  key: string;
  displayName: string;
  category: ProviderCategory;
  colorHex: string;
  syncMode: ProviderSyncMode;
  isConfigured: boolean;
  yearToDateUsd: number;
  thisMonthUsd: number;
  lastMonthUsd: number;
  lastSyncedAt?: string;
  lastSyncStatus?: string;
  lastSyncError?: string;
  billingPortalUrl?: string;
  notes?: string;
}

export interface CategoryBreakdown {
  category: ProviderCategory;
  colorHex: string;
  yearToDateUsd: number;
  thisMonthUsd: number;
}

export interface CumulativePoint {
  month: string;
  monthlyUsd: number;
  cumulativeUsd: number;
}

export interface SpendEntry {
  id: string;
  providerAccountId: string;
  providerKey: string;
  providerName: string;
  providerColorHex: string;
  category: ProviderCategory;
  periodStart: string;
  periodEnd: string;
  billingMonth: string;
  serviceName: string;
  description?: string;
  amountUsd: number;
  currency: string;
  source: SpendSource;
  invoiceId?: string;
}

export interface DashboardSummary {
  year: number;
  currentMonth: string;
  lastMonth: string;
  yearToDateUsd: number;
  thisMonthUsd: number;
  lastMonthUsd: number;
  monthOverMonthPercent?: number | null;
  projectedAnnualUsd: number;
  activeProviderCount: number;
  configuredApiCount: number;
  invoiceCount: number;
  lastSyncedAt?: string;
  months: string[];
  monthlySeries: ProviderSeries[];
  providerBreakdown: ProviderBreakdown[];
  categoryBreakdown: CategoryBreakdown[];
  cumulativeYtd: CumulativePoint[];
  recentEntries: SpendEntry[];
}

export interface Invoice {
  id: string;
  providerAccountId: string;
  providerKey: string;
  providerName: string;
  providerColorHex: string;
  invoiceNumber: string;
  issuedDate: string;
  periodStart?: string;
  periodEnd?: string;
  amountUsd: number;
  currency: string;
  status: InvoiceStatus;
  externalUrl?: string;
  hasStoredPdf: boolean;
  storedPdfFileName?: string;
  notes?: string;
}

export interface RecurringExpense {
  id: string;
  providerAccountId: string;
  providerKey: string;
  providerName: string;
  providerColorHex: string;
  name: string;
  serviceName: string;
  amountUsd: number;
  cadence: BillingCadence;
  billingDay: number;
  startDate: string;
  endDate?: string;
  nextRenewalDate?: string;
  isActive: boolean;
  notes?: string;
}

export interface SyncRunSummary {
  completedAt: string;
  providers: Array<{
    providerKey: string;
    displayName: string;
    isConfigured: boolean;
    succeeded: boolean;
    message: string;
    error?: string;
  }>;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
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

export const api = {
  getMe: () => request<CurrentUser>('/api/auth/me'),
  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),
  getDashboard: (year: number) => request<DashboardSummary>(`/api/dashboard?year=${year}`),
  getInvoices: (providerKey?: string) =>
    request<Invoice[]>(providerKey ? `/api/invoices?providerKey=${encodeURIComponent(providerKey)}` : '/api/invoices'),
  getRecurring: () => request<RecurringExpense[]>('/api/recurring'),
  createEntry: (payload: {
    providerKey: string;
    periodStart: string;
    periodEnd?: string;
    serviceName: string;
    description?: string;
    amountUsd: number;
  }) => request<SpendEntry>('/api/entries', { method: 'POST', body: JSON.stringify(payload) }),
  deleteEntry: (id: string) => request<void>(`/api/entries/${id}`, { method: 'DELETE' }),
  createInvoice: (payload: {
    providerKey: string;
    invoiceNumber: string;
    issuedDate: string;
    amountUsd: number;
    status: InvoiceStatus;
    externalUrl?: string;
    notes?: string;
    alsoCreateSpendEntry: boolean;
    serviceName?: string;
  }) => request<Invoice>('/api/invoices', { method: 'POST', body: JSON.stringify(payload) }),
  uploadInvoicePdf: (id: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<{ id: string; storedPdfFileName: string }>(`/api/invoices/${id}/document`, {
      method: 'POST',
      body: fd,
    });
  },
  deleteInvoice: (id: string) => request<void>(`/api/invoices/${id}`, { method: 'DELETE' }),
  createRecurring: (payload: {
    providerKey: string;
    name: string;
    serviceName: string;
    amountUsd: number;
    cadence: BillingCadence;
    billingDay: number;
    startDate: string;
    nextRenewalDate?: string;
    notes?: string;
  }) => request<RecurringExpense>('/api/recurring', { method: 'POST', body: JSON.stringify(payload) }),
  deleteRecurring: (id: string) => request<void>(`/api/recurring/${id}`, { method: 'DELETE' }),
  syncProviders: (providerKey?: string) =>
    request<SyncRunSummary>(providerKey ? `/api/sync?providerKey=${encodeURIComponent(providerKey)}` : '/api/sync', {
      method: 'POST',
    }),
  importSimplifiCsv: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<{ imported: number; skipped: number }>('/api/import/simplifi', {
      method: 'POST',
      body: fd,
    });
  },
};
