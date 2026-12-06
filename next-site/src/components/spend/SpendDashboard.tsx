"use client";

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Cloud,
  CreditCard,
  ExternalLink,
  FileText,
  LogOut,
  Plus,
  RefreshCw,
  Repeat,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  api,
  apiUrl,
  type CurrentUser,
  type DashboardSummary,
  type Invoice,
  type RecurringExpense,
} from './api';
import { formatMonthLabel, formatUsd, GRAPH_COLORS } from './colors';
import {
  CategoryBarChart,
  CumulativeYtdChart,
  MonthlySpendChart,
  ProviderDonutChart,
} from './Charts';
import { AddEntryModal, AddInvoiceModal, AddRecurringModal } from './Modals';

type Tab = 'overview' | 'invoices' | 'providers';

export function SpendDashboard() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [tab, setTab] = useState<Tab>('overview');
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [recurring, setRecurring] = useState<RecurringExpense[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [invoiceFilter, setInvoiceFilter] = useState<string>('');
  const [showAddEntry, setShowAddEntry] = useState(false);
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [showAddRecurring, setShowAddRecurring] = useState(false);

  const loadData = useCallback(async (selectedYear: number) => {
    setLoading(true);
    try {
      const [dash, invs, recs] = await Promise.all([
        api.getDashboard(selectedYear),
        api.getInvoices(),
        api.getRecurring(),
      ]);
      setDashboard(dash);
      setInvoices(invs);
      setRecurring(recs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    api
      .getMe()
      .then((me) => {
        setUser(me);
        return loadData(year);
      })
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, [loadData, year]);

  async function handleSync(providerKey?: string) {
    setSyncing(true);
    setSyncToast(null);
    try {
      const res = await api.syncProviders(providerKey);
      const okCount = res.providers.filter((p) => p.isConfigured && p.succeeded).length;
      const configuredCount = res.providers.filter((p) => p.isConfigured).length;
      setSyncToast(
        configuredCount > 0
          ? `Synced ${okCount}/${configuredCount} live API provider(s).`
          : 'Materialized recurring subscriptions.'
      );
      await loadData(year);
    } catch (err) {
      setSyncToast(err instanceof Error ? `Sync error: ${err.message}` : 'Sync failed');
    } finally {
      setSyncing(false);
    }
  }

  async function handleLogout() {
    await api.logout();
    setUser(null);
    setDashboard(null);
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0085f2] border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex min-h-[70vh] w-[92%] max-w-[1150px] items-center justify-center py-12">
        <div
          data-spend-card
          className="w-full max-w-md border border-[#d4dcd9] border-l-4 border-l-[#0085f2] bg-white p-8 shadow-sm"
        >
          <div className="mb-5 flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center text-white"
              style={{ backgroundColor: GRAPH_COLORS.azure }}
            >
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#323c34]">Cloud &amp; AI Spend</h1>
              <p className="text-xs text-[#6d7972]">Private dashboard · taylorchasewhite.com/spend</p>
            </div>
          </div>
          <p className="mb-6 text-sm leading-relaxed text-[#555f58]">
            Sign in with an allowlisted Google account to view cloud infrastructure, AI API, hosting, and domain spending and invoices.
          </p>
          <a
            href={apiUrl('/api/auth/login')}
            className="flex w-full items-center justify-center gap-2.5 bg-[#0085f2] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0070cc]"
          >
            Continue with Google
          </a>
        </div>
      </div>
    );
  }

  const filteredInvoices = invoiceFilter
    ? invoices.filter((i) => i.providerKey === invoiceFilter)
    : invoices;

  return (
    <div data-app-surface="spend" className="mx-auto w-[92%] max-w-[1150px] space-y-6 py-6 sm:py-8">
      <section data-spend-card className="border border-[#d4dcd9] bg-white px-5 pt-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center text-white"
              style={{ backgroundColor: GRAPH_COLORS.azure }}
            >
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#323c34]">Cloud &amp; AI Spend</h1>
              <p className="text-xs text-[#6d7972]">
                {dashboard?.lastSyncedAt
                  ? `Last synced ${new Date(dashboard.lastSyncedAt).toLocaleString()}`
                  : 'Unified Cloud, AI & Domain Ledger'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="border border-[#d4dcd9] bg-white px-2.5 py-1.5 text-sm font-medium text-[#323c34] focus:border-[#0085f2] focus:outline-none"
            >
              {[new Date().getFullYear(), new Date().getFullYear() - 1].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-1.5 border border-[#d4dcd9] bg-white px-3 py-1.5 text-sm font-medium text-[#323c34] hover:bg-slate-50">
              <FileText className="h-4 w-4 text-[#0085f2]" />
              <span>Import Simplifi CSV</span>
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setSyncing(true);
                  try {
                    const res = await api.importSimplifiCsv(file);
                    setSyncToast(`Simplifi import complete: ${res.imported} new charge(s) imported, ${res.skipped} skipped.`);
                    await loadData(year);
                  } catch (err) {
                    setSyncToast(err instanceof Error ? `Import error: ${err.message}` : 'Import failed');
                  } finally {
                    setSyncing(false);
                  }
                }}
              />
            </label>

            <button
              type="button"
              onClick={() => handleSync()}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 border border-[#d4dcd9] bg-white px-3 py-1.5 text-sm font-medium text-[#323c34] hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin text-[#0085f2]' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync Now'}
            </button>

            <button
              type="button"
              onClick={() => setShowAddEntry(true)}
              className="inline-flex items-center gap-1.5 bg-[#0085f2] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#0070cc]"
            >
              <Plus className="h-4 w-4" />
              Log Charge
            </button>

            <div className="ml-1 flex items-center gap-2 border-l border-[#d4dcd9] pl-2.5">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.displayName} className="h-7 w-7 rounded-full" />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                  {user.displayName[0]}
                </div>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="p-1.5 text-[#6d7972] hover:bg-slate-100 hover:text-[#323c34]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="-mx-5 flex gap-1 border-t border-[#d4dcd9] px-5">
          {(
            [
              { id: 'overview', label: 'Overview', icon: Activity },
              { id: 'invoices', label: `Invoices & Docs (${invoices.length})`, icon: FileText },
              { id: 'providers', label: 'Providers & Subscriptions', icon: Cloud },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              data-tab-btn={tab === id ? 'active' : 'inactive'}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                tab === id
                  ? 'border-[#0085f2] text-[#0085f2]'
                  : 'border-transparent text-[#6d7972] hover:text-[#323c34]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </section>

      {syncToast && (
        <div className="flex items-center justify-between border border-[#0085f2]/30 border-l-4 border-l-[#0085f2] bg-[#e6f3fe] px-4 py-3 text-sm text-[#005aa3]">
          <span>{syncToast}</span>
          <button type="button" onClick={() => setSyncToast(null)} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {loading && !dashboard ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0085f2] border-t-transparent" />
        </div>
      ) : null}

      {dashboard && tab === 'overview' && (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label={`Year-to-Date (${dashboard.year})`}
              value={formatUsd(dashboard.yearToDateUsd)}
              accent={GRAPH_COLORS.azure}
              sub={`${dashboard.activeProviderCount} active provider(s)`}
              icon={<Wallet className="h-5 w-5" />}
            />
            <KpiCard
              label={`This Month (${formatMonthLabel(dashboard.currentMonth)})`}
              value={formatUsd(dashboard.thisMonthUsd)}
              accent={GRAPH_COLORS.wisteria}
              sub={
                dashboard.monthOverMonthPercent != null
                  ? `${dashboard.monthOverMonthPercent >= 0 ? '+' : ''}${dashboard.monthOverMonthPercent}% vs last month`
                  : 'Current billing period'
              }
              trend={dashboard.monthOverMonthPercent}
              icon={<Calendar className="h-5 w-5" />}
            />
            <KpiCard
              label={`Last Month (${formatMonthLabel(dashboard.lastMonth)})`}
              value={formatUsd(dashboard.lastMonthUsd)}
              accent={GRAPH_COLORS.tangerine}
              sub="Prior closed month"
              icon={<CreditCard className="h-5 w-5" />}
            />
            <KpiCard
              label="Projected Annual Run Rate"
              value={formatUsd(dashboard.projectedAnnualUsd)}
              accent={GRAPH_COLORS.mediterranean}
              sub={`${dashboard.configuredApiCount} live API(s) · ${dashboard.invoiceCount} invoice(s)`}
              icon={<TrendingUp className="h-5 w-5" />}
            />
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div data-spend-card className="border border-[#d4dcd9] bg-white p-5 shadow-sm lg:col-span-2">
              <div className="mb-3">
                <h2 className="text-base font-semibold text-slate-900">Monthly Spend by Provider</h2>
                <p className="text-xs text-slate-500">Rolling 12-month stacked breakdown</p>
              </div>
              <MonthlySpendChart months={dashboard.months} series={dashboard.monthlySeries} />
            </div>

            <div data-spend-card className="border border-[#d4dcd9] bg-white p-5 shadow-sm">
              <div className="mb-3">
                <h2 className="text-base font-semibold text-slate-900">YTD Share by Provider</h2>
                <p className="text-xs text-slate-500">Proportional spend across services</p>
              </div>
              <ProviderDonutChart providers={dashboard.providerBreakdown} totalYtd={dashboard.yearToDateUsd} />
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div data-spend-card className="border border-[#d4dcd9] bg-white p-5 shadow-sm">
              <div className="mb-3">
                <h2 className="text-base font-semibold text-slate-900">Cumulative YTD Trajectory</h2>
                <p className="text-xs text-slate-500">Running {dashboard.year} total vs monthly spend</p>
              </div>
              <CumulativeYtdChart points={dashboard.cumulativeYtd} />
            </div>

            <div data-spend-card className="border border-[#d4dcd9] bg-white p-5 shadow-sm">
              <div className="mb-3">
                <h2 className="text-base font-semibold text-slate-900">Spend by Category</h2>
                <p className="text-xs text-slate-500">AI vs Cloud vs Hosting vs Domains</p>
              </div>
              <CategoryBarChart categories={dashboard.categoryBreakdown} />
            </div>
          </section>

          <section data-spend-card className="border border-[#d4dcd9] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Recent Spend Ledger</h2>
                <p className="text-xs text-slate-500">API-synced usage, recurring subscriptions, and manual entries</p>
              </div>
              <button type="button" onClick={() => setShowAddEntry(true)} className="text-xs font-semibold text-[#0085f2] hover:underline">
                + Add Manual Charge
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="pb-2.5 pr-4">Date</th>
                    <th className="pb-2.5 pr-4">Provider</th>
                    <th className="pb-2.5 pr-4">Service</th>
                    <th className="pb-2.5 pr-4">Source</th>
                    <th className="pb-2.5 pr-4 text-right">Amount</th>
                    <th className="pb-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dashboard.recentEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap py-3 pr-4 text-slate-600">{entry.periodStart}</td>
                      <td className="whitespace-nowrap py-3 pr-4">
                        <span className="inline-flex items-center gap-2 font-medium text-slate-900">
                          <span className="h-2.5 w-2.5" style={{ backgroundColor: entry.providerColorHex }} />
                          {entry.providerName}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-800">{entry.serviceName}</div>
                        {entry.description && <div className="text-xs text-slate-400">{entry.description}</div>}
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4">
                        <span className="bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{entry.source}</span>
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4 text-right font-semibold text-slate-900">
                        {formatUsd(entry.amountUsd)}
                      </td>
                      <td className="whitespace-nowrap py-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deleteEntry(entry.id);
                            await loadData(year);
                          }}
                          title="Delete entry"
                          className="p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {dashboard && tab === 'invoices' && (
        <section data-spend-card className="border border-[#d4dcd9] bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Invoices &amp; Receipts</h2>
              <p className="text-xs text-slate-500">Direct Stripe/portal links and archived PDFs in Cloudflare R2</p>
            </div>
            <div className="flex items-center gap-2.5">
              <select
                value={invoiceFilter}
                onChange={(e) => setInvoiceFilter(e.target.value)}
                className="border border-slate-300 px-3 py-2 text-sm text-slate-700"
              >
                <option value="">All Providers</option>
                {dashboard.providerBreakdown.map((p) => (
                  <option key={p.key} value={p.key}>{p.displayName}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowAddInvoice(true)}
                className="inline-flex items-center gap-1.5 bg-[#0085f2] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0070cc]"
              >
                <Plus className="h-4 w-4" />
                Add / Upload Invoice
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="pb-2.5 pr-4">Issued</th>
                  <th className="pb-2.5 pr-4">Provider</th>
                  <th className="pb-2.5 pr-4">Invoice #</th>
                  <th className="pb-2.5 pr-4">Status</th>
                  <th className="pb-2.5 pr-4 text-right">Amount</th>
                  <th className="pb-2.5 text-right">Document</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap py-3 pr-4 text-slate-600">{inv.issuedDate}</td>
                    <td className="whitespace-nowrap py-3 pr-4">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-900">
                        <span className="h-2.5 w-2.5" style={{ backgroundColor: inv.providerColorHex }} />
                        {inv.providerName}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-mono text-xs font-semibold text-slate-800">{inv.invoiceNumber}</div>
                      {inv.notes && <div className="text-xs text-slate-400">{inv.notes}</div>}
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4">
                      <span className="bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{inv.status}</span>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 text-right font-semibold text-slate-900">
                      {formatUsd(inv.amountUsd)}
                    </td>
                    <td className="whitespace-nowrap py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        {inv.hasStoredPdf && (
                          <a href={apiUrl(`/api/invoices/${inv.id}/document`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 bg-[#e6f3fe] px-2.5 py-1 text-xs font-semibold text-[#0085f2] hover:bg-[#d1e9fd]">
                            <FileText className="h-3.5 w-3.5" /> PDF
                          </a>
                        )}
                        {inv.externalUrl && (
                          <a href={inv.externalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
                            View <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deleteInvoice(inv.id);
                            await loadData(year);
                          }}
                          className="p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {dashboard && tab === 'providers' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {dashboard.providerBreakdown.map((p) => (
              <div
                key={p.id}
                data-spend-card
                className="flex flex-col justify-between border border-[#d4dcd9] bg-white p-5 shadow-sm"
                style={{ borderLeft: `4px solid ${p.colorHex}` }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-slate-900">{p.displayName}</h3>
                      <span className="text-xs font-medium text-slate-400">{p.category} · {p.syncMode}</span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium ${
                        p.isConfigured ? 'bg-emerald-50 text-emerald-700' : p.syncMode === 'Manual' ? 'bg-slate-100 text-slate-600' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {p.isConfigured && <CheckCircle2 className="h-3 w-3" />}
                      {p.isConfigured ? 'API Live' : p.syncMode === 'Manual' ? 'Manual / Sub' : 'API Key Needed'}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 bg-slate-50 p-3 text-center">
                    <div><div className="text-[11px] uppercase tracking-wide text-slate-400">YTD</div><div className="text-sm font-bold text-slate-900">{formatUsd(p.yearToDateUsd)}</div></div>
                    <div><div className="text-[11px] uppercase tracking-wide text-slate-400">This Mo</div><div className="text-sm font-semibold text-slate-800">{formatUsd(p.thisMonthUsd)}</div></div>
                    <div><div className="text-[11px] uppercase tracking-wide text-slate-400">Last Mo</div><div className="text-sm font-semibold text-slate-600">{formatUsd(p.lastMonthUsd)}</div></div>
                  </div>

                  {p.notes && <p className="mt-3 text-xs leading-relaxed text-slate-500">{p.notes}</p>}
                  {p.lastSyncError && (
                    <p className="mt-2 border-l-2 border-rose-500 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700">{p.lastSyncError}</p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  {p.billingPortalUrl ? (
                    <a href={p.billingPortalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0085f2]">
                      Billing Portal <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : <span />}
                  {p.isConfigured && (
                    <button type="button" onClick={() => handleSync(p.key)} disabled={syncing} className="inline-flex items-center gap-1 text-xs font-semibold text-[#0085f2] hover:underline">
                      <RefreshCw className="h-3 w-3" /> Sync
                    </button>
                  )}
                </div>
              </div>
            ))}
          </section>

          <section data-spend-card className="border border-[#d4dcd9] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Repeat className="h-5 w-5 text-[#0085f2]" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Recurring Subscriptions</h2>
                  <p className="text-xs text-slate-500">Fixed monthly/annual plans automatically materialized into YTD totals</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowAddRecurring(true)} className="inline-flex items-center gap-1.5 bg-[#0085f2] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0070cc]">
                <Plus className="h-4 w-4" /> Add Subscription
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {recurring.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <span className="h-3 w-3" style={{ backgroundColor: r.providerColorHex }} />
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{r.name}</div>
                      <div className="text-xs text-slate-500">{r.providerName} · {r.cadence} on day {r.billingDay} · Since {r.startDate}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-slate-900">
                      {formatUsd(r.amountUsd)}<span className="text-xs font-normal text-slate-400">/{r.cadence === 'Annual' ? 'yr' : 'mo'}</span>
                    </span>
                    <button type="button" onClick={async () => { await api.deleteRecurring(r.id); await loadData(year); }} className="p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {showAddEntry && dashboard && <AddEntryModal providers={dashboard.providerBreakdown} onClose={() => setShowAddEntry(false)} onSaved={() => loadData(year)} />}
      {showAddInvoice && dashboard && <AddInvoiceModal providers={dashboard.providerBreakdown} onClose={() => setShowAddInvoice(false)} onSaved={() => loadData(year)} />}
      {showAddRecurring && dashboard && <AddRecurringModal providers={dashboard.providerBreakdown} onClose={() => setShowAddRecurring(false)} onSaved={() => loadData(year)} />}
    </div>
  );
}

function KpiCard({
  label, value, sub, accent, icon, trend,
}: {
  label: string; value: string; sub: string; accent: string; icon: React.ReactNode; trend?: number | null;
}) {
  return (
    <div data-spend-card className="border border-[#d4dcd9] bg-white p-5 shadow-sm" style={{ borderLeft: `4px solid ${accent}` }}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</span>
        <div className="flex h-9 w-9 items-center justify-center" style={{ backgroundColor: `${accent}18`, color: accent }}>{icon}</div>
      </div>
      <div className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">{value}</div>
      <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
        {trend != null && (trend > 0 ? <ArrowUpRight className="h-3.5 w-3.5 text-rose-500" /> : <ArrowDownRight className="h-3.5 w-3.5 text-emerald-500" />)}
        <span>{sub}</span>
      </div>
    </div>
  );
}
