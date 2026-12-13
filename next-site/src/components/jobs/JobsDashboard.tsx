"use client";

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Home,
  LogOut,
  Mail,
  Play,
  RefreshCw,
  Save,
  Sliders,
  XCircle,
} from 'lucide-react';
import {
  apiUrl,
  jobsApi,
  type CurrentUser,
  type DayOfWeekName,
  type JobCadence,
  type JobRunStatus,
  type JobsOverviewResponse,
  type PropertyChangeEvent,
  type PropertyWatchSummary,
  type ScheduledJobDescriptor,
} from './api';

type Tab = 'schedule' | 'property';

const DAYS: DayOfWeekName[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const APP_COLORS: Record<string, string> = {
  jobs: '#0091ea',
  news: '#69c300',
  journal: '#b429cc',
  spend: '#ff9200',
};

function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12:00 AM';
  if (h < 12) return `${h}:00 AM`;
  if (h === 12) return '12:00 PM';
  return `${h - 12}:00 PM`;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatMoney(v?: number | null): string {
  if (v === null || v === undefined) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v);
}

function statusPill(status?: JobRunStatus | null) {
  switch (status) {
    case 'Changed':
      return 'bg-amber-100 text-amber-800 border-amber-300';
    case 'Succeeded':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'Failed':
      return 'bg-red-100 text-red-800 border-red-300';
    case 'Running':
      return 'bg-sky-100 text-sky-800 border-sky-300';
    default:
      return 'bg-zinc-100 text-zinc-700 border-zinc-300';
  }
}

function formatDayHeading(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  if (sameDay(d, now)) return `Today · ${label}`;
  if (sameDay(d, yesterday)) return `Yesterday · ${label}`;
  return label;
}

function severityPill(severity: string): string {
  switch (severity.toLowerCase()) {
    case 'critical':
      return 'bg-red-600 text-white border-red-700 font-semibold';
    case 'high':
      return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900';
    case 'medium':
      return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900';
    default:
      return 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700';
  }
}

function groupEventsByDay(events: PropertyChangeEvent[]): Array<{ dayKey: string; label: string; items: PropertyChangeEvent[] }> {
  const map = new Map<string, { dayKey: string; label: string; items: PropertyChangeEvent[] }>();
  for (const ev of events) {
    const d = new Date(ev.detectedAt);
    const dayKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const existing = map.get(dayKey);
    if (existing) {
      existing.items.push(ev);
    } else {
      map.set(dayKey, { dayKey, label: formatDayHeading(ev.detectedAt), items: [ev] });
    }
  }
  return Array.from(map.values());
}

function PropertyChangeRow({ ev }: { ev: PropertyChangeEvent }) {
  const isDiff = Boolean(ev.previousValue);
  return (
    <div className="p-3.5 text-xs space-y-2 bg-white dark:bg-zinc-900/50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`px-1.5 py-0.5 rounded border text-[11px] font-medium ${severityPill(ev.severity)}`}>
            {ev.severity}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium">
            {ev.category}
          </span>
          <span className="px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-[11px]">
            {isDiff ? 'Changed' : 'New record'}
          </span>
          <span className="font-semibold text-sm">{ev.title}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0 text-[11px]">
          {ev.emailedAt ? (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
              <Mail className="w-3 h-3" />
              Emailed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
              <Mail className="w-3 h-3" />
              Not emailed
            </span>
          )}
          <span className="opacity-60">{formatDateTime(ev.detectedAt)}</span>
        </div>
      </div>

      {isDiff ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5">
          <span className="line-through opacity-60">{ev.previousValue}</span>
          <ArrowRight className="w-3.5 h-3.5 opacity-50 shrink-0" />
          <span className="font-medium text-zinc-900 dark:text-zinc-100">{ev.currentValue ?? '—'}</span>
        </div>
      ) : (
        ev.currentValue && (
          <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200 dark:border-zinc-800 px-2.5 py-1.5 text-zinc-700 dark:text-zinc-300">
            {ev.currentValue}
          </div>
        )
      )}

      {ev.sourceUrl && (
        <a
          href={ev.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="text-[#0091ea] hover:underline inline-flex items-center gap-1"
        >
          View source record <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
  );
}

export function JobsDashboard() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [tab, setTab] = useState<Tab>('schedule');
  const [overview, setOverview] = useState<JobsOverviewResponse | null>(null);
  const [watches, setWatches] = useState<PropertyWatchSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [draftSchedule, setDraftSchedule] = useState<{
    isEnabled: boolean;
    cadence: JobCadence;
    dayOfWeek: DayOfWeekName;
    hourLocal: number;
    timeZoneId: string;
  } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, w] = await Promise.all([jobsApi.getOverview(), jobsApi.getWatches()]);
      setOverview(ov);
      setWatches(w);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    jobsApi
      .getMe()
      .then((me) => {
        setUser(me);
        return loadAll();
      })
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, [loadAll]);

  function startEdit(job: ScheduledJobDescriptor) {
    setEditingJobId(`${job.appKey}:${job.id}`);
    setDraftSchedule({
      isEnabled: job.schedule.isEnabled,
      cadence: job.schedule.cadence,
      dayOfWeek: job.schedule.dayOfWeek ?? 'Saturday',
      hourLocal: job.schedule.hourLocal,
      timeZoneId: job.schedule.timeZoneId || 'America/New_York',
    });
  }

  async function saveSchedule(job: ScheduledJobDescriptor) {
    if (!draftSchedule) return;
    const key = `${job.appKey}:${job.id}`;
    setBusyKey(key);
    try {
      await jobsApi.updateSchedule(job.appKey, job.id, {
        isEnabled: draftSchedule.isEnabled,
        cadence: draftSchedule.cadence,
        dayOfWeek: draftSchedule.cadence === 'Weekly' ? draftSchedule.dayOfWeek : null,
        hourLocal: draftSchedule.hourLocal,
        timeZoneId: draftSchedule.timeZoneId,
      });
      setEditingJobId(null);
      setDraftSchedule(null);
      setToast(`Saved schedule for ${job.name}`);
      await loadAll();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Failed to update schedule');
    } finally {
      setBusyKey(null);
    }
  }

  async function runNow(job: ScheduledJobDescriptor) {
    const key = `${job.appKey}:${job.id}`;
    setBusyKey(key);
    try {
      const res = await jobsApi.triggerJob(job.appKey, job.id);
      setToast(res.message || `Triggered ${job.name}`);
      await loadAll();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Failed to trigger job');
    } finally {
      setBusyKey(null);
    }
  }

  if (!authChecked) {
    return (
      <div className="max-w-5xl mx-auto py-16 text-center text-sm opacity-70">
        Checking session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto my-16 p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 text-center space-y-4">
        <Clock className="w-10 h-10 mx-auto text-[#0091ea]" />
        <h1 className="text-2xl font-semibold">Jobs &amp; Automations</h1>
        <p className="text-sm opacity-75">
          Sign in with an authorized Google account to view and schedule Cloudflare automations across
          News, Journal, Spend, and Property Watchers.
        </p>
        <a
          href={apiUrl('/api/auth/login?returnUrl=/jobs')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0091ea] text-white font-medium text-sm hover:opacity-90 transition"
        >
          Sign in with Google
        </a>
      </div>
    );
  }

  const jobs = overview?.jobs ?? [];
  const sources = overview?.sources ?? [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-[#0091ea]" />
            <h1 className="text-2xl font-bold tracking-tight">Jobs &amp; Automations</h1>
          </div>
          <p className="text-sm opacity-70 mt-1">
            Unified schedule across Cloudflare containers &amp; standalone property watchers.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={async () => {
              await jobsApi.logout();
              setUser(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm opacity-75 hover:opacity-100 transition"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sm">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-xs underline opacity-75">
            Dismiss
          </button>
        </div>
      )}

      {/* Connected Apps Health Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {sources.map((src) => (
          <a
            key={src.appKey}
            href={src.appUrl}
            className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/60 hover:border-zinc-400 transition flex items-center justify-between"
          >
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: APP_COLORS[src.appKey] ?? '#9ca3af' }}
                />
                <span className="font-medium text-sm">{src.appName}</span>
              </div>
              <div className="text-xs opacity-65 mt-1">
                {src.isReachable
                  ? `${src.jobCount} job${src.jobCount === 1 ? '' : 's'}`
                  : src.errorMessage || 'Offline'}
              </div>
            </div>
            {src.isReachable ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-amber-500 shrink-0" />
            )}
          </a>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-zinc-200 dark:border-zinc-800">
        <button
          onClick={() => setTab('schedule')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition inline-flex items-center gap-2 ${
            tab === 'schedule'
              ? 'border-[#0091ea] text-[#0091ea]'
              : 'border-transparent opacity-65 hover:opacity-100'
          }`}
        >
          <Calendar className="w-4 h-4" />
          All Scheduled Jobs ({jobs.length})
        </button>
        <button
          onClick={() => setTab('property')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition inline-flex items-center gap-2 ${
            tab === 'property'
              ? 'border-[#0091ea] text-[#0091ea]'
              : 'border-transparent opacity-65 hover:opacity-100'
          }`}
        >
          <Home className="w-4 h-4" />
          Property Watchers ({watches.length})
        </button>
      </div>

      {/* TAB 1: All Scheduled Jobs + Weekly Visual Matrix */}
      {tab === 'schedule' && (
        <div className="space-y-6">
          {/* Weekly Visual Schedule Grid */}
          <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/60">
            <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0091ea]" />
              Weekly Automation Calendar
            </h2>
            <div className="grid grid-cols-7 gap-2 text-xs">
              {DAYS.map((day) => {
                const dayJobs = jobs.filter(
                  (j) =>
                    j.schedule.isEnabled &&
                    (j.schedule.cadence === 'Daily' ||
                      j.schedule.cadence === 'Hourly' ||
                      (j.schedule.cadence === 'Weekly' && j.schedule.dayOfWeek === day)),
                );
                return (
                  <div
                    key={day}
                    className="p-2 rounded-lg border border-zinc-200/80 dark:border-zinc-800 min-h-[92px] space-y-1.5"
                  >
                    <div className="font-semibold opacity-75">{day.slice(0, 3)}</div>
                    {dayJobs.map((j) => (
                      <div
                        key={`${day}-${j.appKey}-${j.id}`}
                        className="px-1.5 py-1 rounded text-[11px] leading-tight text-white truncate"
                        style={{ backgroundColor: APP_COLORS[j.appKey] ?? '#64748b' }}
                        title={`${j.name} — ${formatHour(j.schedule.hourLocal)} (${j.schedule.timeZoneId})`}
                      >
                        <div className="font-medium truncate">{j.name}</div>
                        <div className="opacity-90">
                          {j.schedule.cadence === 'Hourly' ? 'Hourly' : formatHour(j.schedule.hourLocal)}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Job Cards with Inline Visual Schedule Editor */}
          <div className="grid gap-4">
            {jobs.map((job) => {
              const key = `${job.appKey}:${job.id}`;
              const isEditing = editingJobId === key && draftSchedule !== null;
              const isBusy = busyKey === key;

              return (
                <div
                  key={key}
                  className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/70 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-semibold text-white"
                          style={{ backgroundColor: APP_COLORS[job.appKey] ?? '#64748b' }}
                        >
                          {job.appName}
                        </span>
                        <span className="text-xs opacity-60">{job.category}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] border ${
                            job.schedule.isEnabled
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-zinc-100 text-zinc-600 border-zinc-300'
                          }`}
                        >
                          {job.schedule.isEnabled ? 'Enabled' : 'Paused'}
                        </span>
                        {job.lastRun && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] border ${statusPill(job.lastRun.status)}`}
                          >
                            Last: {job.lastRun.status}
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-semibold flex items-center gap-2">
                        {job.name}
                        {job.appUrl && job.appKey !== 'jobs' && (
                          <a
                            href={job.appUrl}
                            className="text-xs font-normal opacity-60 hover:opacity-100 inline-flex items-center gap-0.5"
                          >
                            Open app <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </h3>
                      <p className="text-sm opacity-75">{job.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {job.canEditSchedule && !isEditing && (
                        <button
                          onClick={() => startEdit(job)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                          Edit Schedule
                        </button>
                      )}
                      {job.canTriggerNow && (
                        <button
                          onClick={() => runNow(job)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0091ea] text-white text-xs font-medium hover:opacity-90 disabled:opacity-50 transition"
                        >
                          <Play className="w-3.5 h-3.5" />
                          {isBusy ? 'Running...' : 'Run Now'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Schedule & Run Summary */}
                  <div className="grid sm:grid-cols-3 gap-3 text-xs bg-zinc-50 dark:bg-zinc-950/50 rounded-lg p-3 border border-zinc-200/70 dark:border-zinc-800/80">
                    <div>
                      <div className="opacity-60">Schedule</div>
                      <div className="font-medium mt-0.5">
                        {job.schedule.cadence === 'Weekly'
                          ? `Weekly (${job.schedule.dayOfWeek ?? 'Monday'}) at ${formatHour(job.schedule.hourLocal)}`
                          : job.schedule.cadence === 'Daily'
                            ? `Daily at ${formatHour(job.schedule.hourLocal)}`
                            : job.schedule.cadence}{' '}
                        <span className="opacity-60">({job.schedule.timeZoneId})</span>
                      </div>
                    </div>
                    <div>
                      <div className="opacity-60">Next Run</div>
                      <div className="font-medium mt-0.5">{formatDateTime(job.nextRunAt)}</div>
                    </div>
                    <div>
                      <div className="opacity-60">Last Run</div>
                      <div className="font-medium mt-0.5">
                        {job.lastRun
                          ? `${formatDateTime(job.lastRun.startedAt)} — ${job.lastRun.summary ?? job.lastRun.status}`
                          : 'Never run'}
                      </div>
                    </div>
                  </div>

                  {/* Inline Visual Schedule Editor */}
                  {isEditing && draftSchedule && (
                    <div className="p-4 rounded-lg border border-[#0091ea]/40 bg-sky-50/40 dark:bg-sky-950/20 space-y-3">
                      <div className="grid sm:grid-cols-5 gap-3 text-xs">
                        <label className="flex items-center gap-2 font-medium">
                          <input
                            type="checkbox"
                            checked={draftSchedule.isEnabled}
                            onChange={(e) =>
                              setDraftSchedule({ ...draftSchedule, isEnabled: e.target.checked })
                            }
                          />
                          Enabled
                        </label>
                        <div>
                          <div className="opacity-70 mb-1">Cadence</div>
                          <select
                            value={draftSchedule.cadence}
                            onChange={(e) =>
                              setDraftSchedule({
                                ...draftSchedule,
                                cadence: e.target.value as JobCadence,
                              })
                            }
                            className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1"
                          >
                            <option value="Daily">Daily</option>
                            <option value="Weekly">Weekly</option>
                            <option value="Hourly">Hourly</option>
                            <option value="Manual">Manual</option>
                          </select>
                        </div>
                        {draftSchedule.cadence === 'Weekly' && (
                          <div>
                            <div className="opacity-70 mb-1">Day of Week</div>
                            <select
                              value={draftSchedule.dayOfWeek}
                              onChange={(e) =>
                                setDraftSchedule({
                                  ...draftSchedule,
                                  dayOfWeek: e.target.value as DayOfWeekName,
                                })
                              }
                              className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1"
                            >
                              {DAYS.map((d) => (
                                <option key={d} value={d}>
                                  {d}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        <div>
                          <div className="opacity-70 mb-1">Local Hour</div>
                          <select
                            value={draftSchedule.hourLocal}
                            onChange={(e) =>
                              setDraftSchedule({
                                ...draftSchedule,
                                hourLocal: Number(e.target.value),
                              })
                            }
                            className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1"
                          >
                            {Array.from({ length: 24 }, (_, h) => (
                              <option key={h} value={h}>
                                {formatHour(h)}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <div className="opacity-70 mb-1">Time Zone</div>
                          <input
                            type="text"
                            value={draftSchedule.timeZoneId}
                            onChange={(e) =>
                              setDraftSchedule({ ...draftSchedule, timeZoneId: e.target.value })
                            }
                            className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => saveSchedule(job)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0091ea] text-white text-xs font-medium hover:opacity-90"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save Schedule
                        </button>
                        <button
                          onClick={() => {
                            setEditingJobId(null);
                            setDraftSchedule(null);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Property Watchers (3462 Linwood Ave) */}
      {tab === 'property' && (
        <div className="space-y-6">
          {watches.some((w) => w.alertEmail && w.emailAlertsConfigured === false) && (
            <div className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">Email alerts are currently paused</div>
                <p className="opacity-85 mt-0.5">
                  SMTP credentials (<code>EMAIL_SMTP_PASSWORD</code>) are not configured on the Jobs
                  API service yet, so detected changes are recorded here in the dashboard without
                  sending email notifications.
                </p>
              </div>
            </div>
          )}

          <details className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/70 p-4 text-xs">
            <summary className="cursor-pointer font-semibold text-sm flex items-center justify-between gap-2 select-none">
              <span>What the Property Watcher monitors (daily public-records checks)</span>
              <span className="text-xs font-normal opacity-60">7 official Cincinnati &amp; Hamilton County sources</span>
            </summary>
            <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800/70">
                  <div className="font-semibold">1. Building &amp; Demo Permits (CAGIS)</div>
                  <p className="opacity-75 mt-1">
                    New permits or status changes for demolition, excavation, retaining walls, new construction, ADUs, additions, and major trade work.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800/70">
                  <div className="font-semibold">2. Planning Hearings &amp; Variances</div>
                  <p className="opacity-75 mt-1">
                    CAGIS eActivities (by address and 20m parcel radius for hearings, development process, and land-use filings) plus City Planning&apos;s MomentumMap (75m radius).
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800/70">
                  <div className="font-semibold">3. Zoning, Overlays &amp; Lot Size</div>
                  <p className="opacity-75 mt-1">
                    Official CAGIS zoning code &amp; ordinance, Hillside / Historic / Urban Design overlays, Auditor land-use class, and deeded acreage (catches parcel splits or consolidations).
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800/70">
                  <div className="font-semibold">4. Ownership, Sales &amp; Taxes (Auditor)</div>
                  <p className="opacity-75 mt-1">
                    Owner name, mailing address, transfer/sale date and price, assessed market value, and delinquent tax balances.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800/70">
                  <div className="font-semibold">5. Deeds, Mortgages &amp; Liens (Recorder)</div>
                  <p className="opacity-75 mt-1">
                    New Hamilton County Recorder instruments (deeds, easements, construction mortgages, mechanic&apos;s liens, covenants) linked to the parcel or LLC.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/70 dark:border-zinc-800/70">
                  <div className="font-semibold">6. Code Enforcement &amp; 311 Requests</div>
                  <p className="opacity-75 mt-1">
                    City of Cincinnati code-enforcement cases (open/status changes, stop-work orders, violations) and 311 service requests at the address.
                  </p>
                </div>
              </div>
              <p className="opacity-75">
                <span className="font-semibold text-red-600 dark:text-red-400">Critical alerts:</span>{' '}
                Demolition, excavation/grading, retaining walls, ADUs, variances, zone changes, planning hearings, MomentumMap development projects, and parcel acreage changes trigger immediate <code>[CRITICAL Property Alert]</code> emails.
              </p>
            </div>
          </details>

          {watches.map((w) => {
            const snap = w.latestSnapshot;
            const openCode =
              snap?.codeEnforcement.filter((c) => c.statusClass?.toUpperCase() === 'OPEN') ?? [];
            const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
            const recent7d = w.recentChanges.filter(
              (ev) => new Date(ev.detectedAt).getTime() >= sevenDaysAgo
            );
            const olderChanges = w.recentChanges.filter(
              (ev) => new Date(ev.detectedAt).getTime() < sevenDaysAgo
            );
            const recentGroups = groupEventsByDay(recent7d);
            const olderGroups = groupEventsByDay(olderChanges);

            return (
              <div
                key={w.id}
                className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/70 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Building2 className="w-5 h-5 text-[#0091ea]" />
                      <h2 className="text-xl font-bold">{w.displayName}</h2>
                      {!snap ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700">
                          Awaiting baseline
                        </span>
                      ) : recent7d.length === 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          No recent changes (7d)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border bg-amber-100 text-amber-800 border-amber-300">
                          <Bell className="w-3.5 h-3.5" />
                          {recent7d.length} change{recent7d.length === 1 ? '' : 's'} in last 7 days
                        </span>
                      )}
                    </div>
                    <p className="text-sm opacity-75">
                      {w.address} · Parcel <code className="text-xs">{w.parcelId}</code>
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs opacity-70">
                      <span>Last checked: {formatDateTime(w.lastCheckedAt)}</span>
                      <span>·</span>
                      <span>
                        Last change: {w.lastChangedAt ? formatDateTime(w.lastChangedAt) : 'None since baseline'}
                      </span>
                      <span>·</span>
                      {w.alertEmail ? (
                        w.emailAlertsConfigured === false ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                            <Mail className="w-3.5 h-3.5" />
                            Alerts paused ({w.alertEmail})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                            <Mail className="w-3.5 h-3.5" />
                            Alerts → {w.alertEmail}
                          </span>
                        )
                      ) : (
                        <span>Dashboard only</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      setBusyKey(`watch:${w.slug}`);
                      try {
                        const run = await jobsApi.runWatchCheck(w.slug);
                        setToast(run.summary || 'Property check complete');
                        await loadAll();
                      } catch (err) {
                        setToast(err instanceof Error ? err.message : 'Check failed');
                      } finally {
                        setBusyKey(null);
                      }
                    }}
                    disabled={busyKey === `watch:${w.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0091ea] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50"
                  >
                    <Play className="w-4 h-4" />
                    {busyKey === `watch:${w.slug}` ? 'Checking Public Records...' : 'Check Now'}
                  </button>
                </div>

                {snap ? (
                  <div className="grid sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40">
                      <div className="opacity-60">Owner &amp; Mailing</div>
                      <div className="font-semibold mt-1">{snap.auditor?.ownerName ?? '—'}</div>
                      <div className="opacity-70 mt-0.5">{snap.auditor?.ownerAddress ?? '—'}</div>
                    </div>
                    <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40">
                      <div className="opacity-60">Auditor Value &amp; Taxes</div>
                      <div className="font-semibold mt-1">
                        2026: {formatMoney(snap.auditor?.marketTotalValue2026)}
                      </div>
                      <div className="opacity-70 mt-0.5">
                        2025: {formatMoney(snap.auditor?.marketTotalValue2025)} · Delq:{' '}
                        {formatMoney(snap.auditor?.delinquentTaxes ?? 0)}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40">
                      <div className="opacity-60">Open Code / Fines</div>
                      <div className="font-semibold mt-1 text-amber-600">
                        {openCode.length} open / {snap.codeEnforcement.length} total
                      </div>
                      <div className="opacity-70 mt-0.5 truncate">
                        {openCode.map((c) => `${c.caseNumber} (${c.status})`).join(', ') || 'None'}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/40">
                      <div className="opacity-60">Permits, Planning &amp; Zoning</div>
                      <div className="font-semibold mt-1">
                        {snap.zoning?.zoningCode ? `${snap.zoning.zoningCode} · ` : ''}
                        {snap.permits.length} permits · {snap.recorderInstruments.length} deeds
                      </div>
                      <div className="opacity-70 mt-0.5">
                        {snap.serviceRequests.length} 311 · {snap.planningProjects.length} planning
                        {snap.zoning?.acreageDeed ? ` · ${snap.zoning.acreageDeed.toFixed(3)} ac` : ''}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-sm opacity-75">
                    No baseline snapshot captured yet. Click <strong>Check Now</strong> to run the
                    first live public-records scan.
                  </div>
                )}

                {w.latestWarnings && (
                  <div className="text-xs text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Source warnings (kept previous values): {w.latestWarnings}
                  </div>
                )}

                {/* Recent Changes (Last 7 Days) */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold flex items-center gap-1.5">
                    <Bell className="w-4 h-4 text-[#0091ea]" />
                    Recent Changes (Last 7 Days)
                  </h3>
                  {recentGroups.length === 0 ? (
                    <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 text-xs flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        No public-record changes detected in the last 7 days.
                        {w.alertEmail && w.emailAlertsConfigured !== false && (
                          <> Alerts will be emailed to <strong>{w.alertEmail}</strong> when anything changes.</>
                        )}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {recentGroups.map((group) => (
                        <div
                          key={group.dayKey}
                          className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden"
                        >
                          <div className="px-3.5 py-2 bg-zinc-50 dark:bg-zinc-950/60 border-b border-zinc-200 dark:border-zinc-800 text-xs font-semibold flex items-center justify-between">
                            <span>{group.label}</span>
                            <span className="opacity-65 font-normal">
                              {group.items.length} change{group.items.length === 1 ? '' : 's'}
                            </span>
                          </div>
                          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                            {group.items.map((ev) => (
                              <PropertyChangeRow key={ev.id} ev={ev} />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {olderGroups.length > 0 && (
                    <details className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                      <summary className="px-3.5 py-2.5 bg-zinc-50 dark:bg-zinc-950/40 text-xs font-medium cursor-pointer select-none flex items-center justify-between">
                        <span>Older Change History ({olderChanges.length})</span>
                        <span className="opacity-60">Click to expand</span>
                      </summary>
                      <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                        {olderGroups.map((group) => (
                          <div key={group.dayKey}>
                            <div className="px-3.5 py-1.5 bg-zinc-50/70 dark:bg-zinc-950/60 text-[11px] font-semibold opacity-75">
                              {group.label} ({group.items.length})
                            </div>
                            <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
                              {group.items.map((ev) => (
                                <PropertyChangeRow key={ev.id} ev={ev} />
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
