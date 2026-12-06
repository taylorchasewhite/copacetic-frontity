"use client";

import { useState } from 'react';
import { X, Upload } from 'lucide-react';
import { api, type BillingCadence, type InvoiceStatus, type ProviderBreakdown } from './api';

const todayIso = () => new Date().toISOString().slice(0, 10);

export function AddEntryModal({
  providers,
  onClose,
  onSaved,
}: {
  providers: ProviderBreakdown[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [providerKey, setProviderKey] = useState(providers[0]?.key ?? 'other');
  const [periodStart, setPeriodStart] = useState(todayIso());
  const [serviceName, setServiceName] = useState('');
  const [description, setDescription] = useState('');
  const [amountUsd, setAmountUsd] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.createEntry({
        providerKey,
        periodStart,
        serviceName: serviceName || 'Subscription / Usage',
        description: description || undefined,
        amountUsd: Number(amountUsd),
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md border border-slate-200 border-l-4 border-l-[#0085f2] bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Log Manual Charge</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Provider</label>
            <select
              value={providerKey}
              onChange={(e) => setProviderKey(e.target.value)}
              className="w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0085f2] focus:outline-none"
            >
              {providers.map((p) => (
                <option key={p.key} value={p.key}>{p.displayName}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Date</label>
              <input type="date" required value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0085f2] focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Amount (USD)</label>
              <input type="number" step="0.01" min="0" required placeholder="19.99" value={amountUsd} onChange={(e) => setAmountUsd(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0085f2] focus:outline-none" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Service / Plan</label>
            <input type="text" required placeholder="e.g., X Premium+, Domain Renewal" value={serviceName} onChange={(e) => setServiceName(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0085f2] focus:outline-none" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Notes (optional)</label>
            <input type="text" placeholder="Optional description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm focus:border-[#0085f2] focus:outline-none" />
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="bg-[#0085f2] px-4 py-2 text-sm font-medium text-white hover:bg-[#0070cc] disabled:opacity-50">{saving ? 'Saving...' : 'Save Charge'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AddInvoiceModal({
  providers,
  onClose,
  onSaved,
}: {
  providers: ProviderBreakdown[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [providerKey, setProviderKey] = useState(providers[0]?.key ?? 'other');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [issuedDate, setIssuedDate] = useState(todayIso());
  const [amountUsd, setAmountUsd] = useState('');
  const [status, setStatus] = useState<InvoiceStatus>('Paid');
  const [externalUrl, setExternalUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [alsoCreateSpendEntry, setAlsoCreateSpendEntry] = useState(true);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const inv = await api.createInvoice({
        providerKey,
        invoiceNumber,
        issuedDate,
        amountUsd: Number(amountUsd),
        status,
        externalUrl: externalUrl || undefined,
        notes: notes || undefined,
        alsoCreateSpendEntry,
      });
      if (pdfFile) await api.uploadInvoicePdf(inv.id, pdfFile);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md border border-slate-200 border-l-4 border-l-[#0085f2] bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Add / Upload Invoice</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={submit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Provider</label>
              <select value={providerKey} onChange={(e) => setProviderKey(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm">
                {providers.map((p) => <option key={p.key} value={p.key}>{p.displayName}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus)} className="w-full border border-slate-300 px-3 py-2 text-sm">
                <option value="Paid">Paid</option><option value="Open">Open</option><option value="Credit">Credit</option><option value="Void">Void</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Invoice #</label>
              <input type="text" required placeholder="INV-2026-001" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Amount (USD)</label>
              <input type="number" step="0.01" min="0" required placeholder="25.00" value={amountUsd} onChange={(e) => setAmountUsd(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Issued Date</label>
            <input type="date" required value={issuedDate} onChange={(e) => setIssuedDate(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Invoice Link (optional)</label>
            <input type="url" placeholder="https://invoice.stripe.com/..." value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Attach PDF (optional)</label>
            <label className="flex cursor-pointer items-center gap-2 border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50">
              <Upload className="h-4 w-4 text-[#0085f2]" />
              <span>{pdfFile ? pdfFile.name : 'Choose PDF invoice file...'}</span>
              <input type="file" accept="application/pdf" className="hidden" onChange={(e) => setPdfFile(e.target.files?.[0] ?? null)} />
            </label>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Notes</label>
            <input type="text" placeholder="Optional notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={alsoCreateSpendEntry} onChange={(e) => setAlsoCreateSpendEntry(e.target.checked)} className="accent-[#0085f2]" />
            Also add to Spend ledger for this month
          </label>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="bg-[#0085f2] px-4 py-2 text-sm font-medium text-white hover:bg-[#0070cc] disabled:opacity-50">{saving ? 'Saving...' : 'Save Invoice'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AddRecurringModal({
  providers,
  onClose,
  onSaved,
}: {
  providers: ProviderBreakdown[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [providerKey, setProviderKey] = useState(providers[0]?.key ?? 'bluehost');
  const [name, setName] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [amountUsd, setAmountUsd] = useState('');
  const [cadence, setCadence] = useState<BillingCadence>('Monthly');
  const [billingDay, setBillingDay] = useState('1');
  const [startDate, setStartDate] = useState(`${new Date().getFullYear()}-01-01`);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.createRecurring({
        providerKey,
        name,
        serviceName: serviceName || name,
        amountUsd: Number(amountUsd),
        cadence,
        billingDay: Number(billingDay),
        startDate,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save subscription');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md border border-slate-200 border-l-4 border-l-[#0085f2] bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">Add Recurring Subscription</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={submit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Provider</label>
            <select value={providerKey} onChange={(e) => setProviderKey(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm">
              {providers.map((p) => <option key={p.key} value={p.key}>{p.displayName}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Subscription Name</label>
            <input type="text" required placeholder="e.g., X Premium+ (Grok)" value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Amount (USD)</label>
              <input type="number" step="0.01" min="0" required placeholder="20.00" value={amountUsd} onChange={(e) => setAmountUsd(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Cadence</label>
              <select value={cadence} onChange={(e) => setCadence(e.target.value as BillingCadence)} className="w-full border border-slate-300 px-3 py-2 text-sm">
                <option value="Monthly">Monthly</option><option value="Annual">Annual</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Start Date</label>
              <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Billing Day (1-28)</label>
              <input type="number" min="1" max="28" required value={billingDay} onChange={(e) => setBillingDay(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Service Label (optional)</label>
            <input type="text" placeholder="Defaults to subscription name" value={serviceName} onChange={(e) => setServiceName(e.target.value)} className="w-full border border-slate-300 px-3 py-2 text-sm" />
          </div>
          {error && <p className="text-xs text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="bg-[#0085f2] px-4 py-2 text-sm font-medium text-white hover:bg-[#0070cc] disabled:opacity-50">{saving ? 'Saving...' : 'Save Subscription'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
