'use client';

import { useState } from 'react';

export interface Subscription {
  id: number;
  status: string;
  gateway: string | null;
  amount: string;
  startsAt: string | null;
  endsAt: string | null;
  adminNotes: string | null;
  user: { id: number; name: string; email: string };
  plan: { name: string; billingPeriod: string } | null;
}

interface Props {
  subscriptions: Subscription[];
  onExtend: (id: number, endsAt: string) => void;
  onCancel: (id: number) => void;
  onSaveNote: (id: number, note: string) => void;
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  onPageChange: (p: number) => void;
}

const avatarVariants = [
  { bg: 'bg-[#630ed41a]', text: 'text-[#630ed4]' },
  { bg: 'bg-[#6a4fa01a]', text: 'text-[#6a4fa0]' },
  { bg: 'bg-slate-100',   text: 'text-slate-600' },
  { bg: 'bg-[#630ed433]', text: 'text-[#630ed4]' },
];

function initials(name: string) {
  return name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
}

function gatewayIcon(gateway: string | null) {
  if (gateway === 'stripe') return 'credit_card';
  if (gateway === 'paypal') return 'payments';
  if (gateway === 'bank_transfer') return 'account_balance';
  return 'payment';
}

function gatewayLabel(gateway: string | null) {
  if (gateway === 'bank_transfer') return 'Bank Transfer';
  if (gateway === 'paypal') return 'PayPal';
  if (gateway === 'stripe') return 'Stripe';
  return gateway ?? '—';
}

function statusBadge(status: string) {
  switch (status) {
    case 'active':    return 'bg-emerald-100 text-emerald-700';
    case 'trialing':  return 'bg-slate-100 text-slate-600';
    case 'pending':   return 'bg-amber-100 text-amber-700';
    case 'cancelled': return 'bg-rose-100 text-rose-700';
    case 'expired':   return 'bg-rose-100 text-rose-700';
    default:          return 'bg-slate-100 text-slate-600';
  }
}

function statusLabel(status: string) {
  if (status === 'pending') return 'Past Due';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function dateColor(sub: Subscription) {
  if (sub.status === 'expired' || sub.status === 'cancelled') return 'text-[#ba1a1a]';
  if (sub.status === 'trialing') return 'text-[#6a4fa0]';
  return 'text-[#630ed4]';
}

function dateLabel(sub: Subscription) {
  if (sub.status === 'active') return 'Renews';
  if (sub.status === 'trialing') return 'Ends';
  if (sub.status === 'expired') return 'Expired';
  if (sub.status === 'cancelled') return 'Ended';
  return 'Ends';
}

export default function SubscriptionTable({
  subscriptions, onExtend, onCancel, onSaveNote,
  total, page, perPage, totalPages, onPageChange,
}: Props) {
  const [extendId, setExtendId] = useState<number | null>(null);
  const [extendDate, setExtendDate] = useState('');
  const [noteId, setNoteId] = useState<number | null>(null);
  const [noteText, setNoteText] = useState('');

  const pageNumbers = Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1);

  return (
    <>
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr style={{ backgroundColor: 'rgba(240,243,255,0.5)' }}>
              <th className="px-6 py-4 font-mono text-[10px] uppercase tracking-widest text-slate-500">User</th>
              <th className="px-6 py-4 font-mono text-[10px] uppercase tracking-widest text-slate-500">Plan</th>
              <th className="px-6 py-4 font-mono text-[10px] uppercase tracking-widest text-slate-500">Status</th>
              <th className="px-6 py-4 font-mono text-[10px] uppercase tracking-widest text-slate-500">Gateway</th>
              <th className="px-6 py-4 font-mono text-[10px] uppercase tracking-widest text-slate-500">Amount</th>
              <th className="px-6 py-4 font-mono text-[10px] uppercase tracking-widest text-slate-500">Dates</th>
              <th className="px-6 py-4 font-mono text-[10px] uppercase tracking-widest text-slate-500 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {subscriptions.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-slate-400 text-sm">
                  No subscriptions found
                </td>
              </tr>
            )}
            {subscriptions.map((sub, i) => {
              const av = avatarVariants[i % avatarVariants.length];
              return (
                <tr key={sub.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${av.bg} ${av.text}`}>
                        {initials(sub.user.name)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#151c27]">{sub.user.name}</p>
                        <p className="text-xs text-slate-400">{sub.user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-[#151c27]">{sub.plan?.name ?? '—'}</span>
                      {sub.plan?.billingPeriod && (
                        <span className="text-[10px] font-mono text-slate-400 uppercase">{sub.plan.billingPeriod}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusBadge(sub.status)}`}>
                      {statusLabel(sub.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-slate-400 text-lg">{gatewayIcon(sub.gateway)}</span>
                      <span className="text-xs font-mono">{gatewayLabel(sub.gateway)}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-bold text-[#151c27]">
                      ${parseFloat(sub.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {sub.status === 'trialing' ? 'USD (Trial)' : `USD/${sub.plan?.billingPeriod === 'yearly' ? 'Year' : 'Month'}`}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      {sub.startsAt && (
                        <span className="text-xs text-[#151c27]">
                          Started: {new Date(sub.startsAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
                        </span>
                      )}
                      {sub.endsAt && (
                        <span className={`text-xs font-bold ${dateColor(sub)}`}>
                          {dateLabel(sub)}: {new Date(sub.endsAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => { setExtendId(sub.id); setExtendDate(sub.endsAt?.slice(0, 10) ?? ''); }}
                        className="p-2 text-slate-400 hover:text-[#630ed4] transition-colors"
                        title="Extend Subscription"
                      >
                        <span className="material-symbols-outlined text-xl">event_repeat</span>
                      </button>
                      <button
                        onClick={() => onCancel(sub.id)}
                        className="p-2 text-slate-400 hover:text-[#ba1a1a] transition-colors"
                        title="Cancel"
                      >
                        <span className="material-symbols-outlined text-xl">cancel</span>
                      </button>
                      <button
                        onClick={() => { setNoteId(sub.id); setNoteText(sub.adminNotes ?? ''); }}
                        className={`p-2 transition-colors ${sub.adminNotes ? 'text-amber-500' : 'text-slate-400 hover:text-[#151c27]'}`}
                        title="Add Note"
                      >
                        <span className="material-symbols-outlined text-xl">sticky_note_2</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="px-6 py-4 flex items-center justify-between border-t border-slate-100" style={{ backgroundColor: 'rgba(240,243,255,0.3)' }}>
          <p className="text-xs text-slate-500 font-mono">
            Showing {total === 0 ? 0 : (page - 1) * perPage + 1}–{Math.min(page * perPage, total)} of {total.toLocaleString()} records
          </p>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              onClick={() => onPageChange(page - 1)}
              className="h-8 w-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-[#630ed4] transition-colors disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-sm">chevron_left</span>
            </button>
            {pageNumbers.map((n) => (
              <button
                key={n}
                onClick={() => onPageChange(n)}
                className={`h-8 w-8 flex items-center justify-center rounded-lg font-bold text-xs transition-colors ${
                  page === n ? 'bg-[#630ed4] text-white' : 'bg-white border border-slate-200 text-[#151c27] hover:bg-slate-50'
                }`}
              >
                {n}
              </button>
            ))}
            <button
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="h-8 w-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-[#630ed4] transition-colors disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-sm">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {extendId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl p-6 w-80 shadow-xl">
            <h3 className="text-base font-semibold text-[#151c27] mb-4">Extend Subscription</h3>
            <label className="block text-sm text-[#4a4455] mb-1">New end date</label>
            <input
              type="date"
              value={extendDate}
              onChange={(e) => setExtendDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-[#151c27] text-sm mb-4"
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setExtendId(null)} className="px-4 py-2 text-sm rounded-lg border border-slate-200 text-[#4a4455] hover:bg-slate-50">Cancel</button>
              <button onClick={() => { onExtend(extendId, extendDate); setExtendId(null); }} className="px-4 py-2 text-sm rounded-lg bg-[#630ed4] text-white hover:opacity-90">Confirm</button>
            </div>
          </div>
        </div>
      )}

      {noteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl p-6 w-96 shadow-xl">
            <h3 className="text-base font-semibold text-[#151c27] mb-1">Admin Note</h3>
            <p className="text-xs text-[#4a4455] mb-3">Internal only — not visible to the user.</p>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              rows={4}
              placeholder="Add a note..."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-[#151c27] text-sm resize-none mb-4"
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setNoteId(null)} className="px-4 py-2 text-sm rounded-lg border border-slate-200 text-[#4a4455] hover:bg-slate-50">Cancel</button>
              <button onClick={() => { onSaveNote(noteId, noteText); setNoteId(null); }} className="px-4 py-2 text-sm rounded-lg bg-[#630ed4] text-white hover:opacity-90">Save Note</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
