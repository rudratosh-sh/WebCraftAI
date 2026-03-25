'use client';

import { useState } from 'react';

interface Transaction {
  id: number;
  transactionId: string;
  status: string;
  paymentMethod: string;
  amount: string;
  currency: string;
  transactionDate: string;
  type: string;
  user: { id: number; name: string; email: string };
  subscription: { plan: { name: string } | null } | null;
}

interface Props {
  transactions: Transaction[];
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  onPageChange: (p: number) => void;
}

type ConfirmAction = 'approve' | 'reject';

interface ConfirmState {
  open: boolean;
  action: ConfirmAction;
  txId: number;
  txRef: string;
  userName: string;
  amount: string;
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

function gatewayIcon(method: string) {
  if (method === 'stripe') return 'credit_card';
  if (method === 'paypal') return 'payments';
  if (method === 'bank_transfer') return 'account_balance';
  return 'payment';
}

function gatewayLabel(method: string) {
  if (method === 'bank_transfer') return 'Bank Transfer';
  if (method === 'paypal') return 'PayPal';
  if (method === 'stripe') return 'Stripe';
  return method;
}

function statusBadge(status: string) {
  if (status === 'completed') return 'bg-emerald-100 text-emerald-700';
  if (status === 'pending')   return 'bg-amber-100 text-amber-700';
  if (status === 'failed')    return 'bg-rose-100 text-rose-700';
  if (status === 'refunded')  return 'bg-slate-100 text-slate-600';
  return 'bg-slate-100 text-slate-600';
}

function statusLabel(status: string) {
  if (status === 'completed') return 'Successful';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function TransactionAdminTable({
  transactions, onApprove, onReject,
  total, page, perPage, totalPages, onPageChange,
}: Props) {
  const [confirm, setConfirm] = useState<ConfirmState>({
    open: false, action: 'approve', txId: 0, txRef: '', userName: '', amount: '',
  });
  const [loading, setLoading] = useState(false);

  const pageNumbers = Array.from({ length: Math.min(totalPages, 3) }, (_, i) => i + 1);

  function openConfirm(action: ConfirmAction, tx: Transaction) {
    setConfirm({
      open: true, action,
      txId: tx.id,
      txRef: tx.transactionId,
      userName: tx.user.name,
      amount: `$${parseFloat(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
    });
  }

  async function handleConfirm() {
    setLoading(true);
    if (confirm.action === 'approve') {
      await onApprove(confirm.txId);
    } else {
      await onReject(confirm.txId);
    }
    setLoading(false);
    setConfirm((s) => ({ ...s, open: false }));
  }

  const isApprove = confirm.action === 'approve';

  return (
    <>
      <div className="bg-white rounded-[2rem] shadow-sm overflow-hidden" style={{ border: '1px solid rgba(241,245,249,0.5)' }}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr style={{ backgroundColor: 'rgba(248,250,252,0.5)' }}>
                <th className="px-6 py-5 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500">User</th>
                <th className="px-6 py-5 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500">Reference</th>
                <th className="px-6 py-5 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500">Description</th>
                <th className="px-6 py-5 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500">Gateway</th>
                <th className="px-6 py-5 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500">Amount</th>
                <th className="px-6 py-5 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500 text-center">Status</th>
                <th className="px-6 py-5 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500">Date</th>
                <th className="px-6 py-5 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-500 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/50">
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400 text-sm">
                    No transactions found
                  </td>
                </tr>
              )}
              {transactions.map((tx, i) => {
                const av = avatarVariants[i % avatarVariants.length];
                const isPendingBT = tx.status === 'pending' && tx.paymentMethod === 'bank_transfer';
                return (
                  <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs flex-shrink-0 ${av.bg} ${av.text}`}>
                          {initials(tx.user.name)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-[#151c27]">{tx.user.name}</p>
                          <p className="text-[10px] text-slate-400">{tx.user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-mono text-xs text-[#630ed4] font-medium tracking-tighter">{tx.transactionId}</span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-[#4a4455] line-clamp-1">
                        {tx.subscription?.plan?.name ?? tx.type.replace(/_/g, ' ')}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                        <span className="material-symbols-outlined text-lg">{gatewayIcon(tx.paymentMethod)}</span>
                        {gatewayLabel(tx.paymentMethod)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-black text-[#151c27]">
                        ${parseFloat(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusBadge(tx.status)}`}>
                        {statusLabel(tx.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-xs text-slate-500 font-mono">
                        {new Date(tx.transactionDate).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {isPendingBT ? (
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openConfirm('approve', tx)}
                            className="w-8 h-8 bg-emerald-100 text-emerald-700 rounded-lg flex items-center justify-center hover:bg-emerald-200 transition-colors"
                            title="Approve"
                          >
                            <span className="material-symbols-outlined text-lg">check</span>
                          </button>
                          <button
                            onClick={() => openConfirm('reject', tx)}
                            className="w-8 h-8 bg-rose-100 text-rose-700 rounded-lg flex items-center justify-center hover:bg-rose-200 transition-colors"
                            title="Reject"
                          >
                            <span className="material-symbols-outlined text-lg">close</span>
                          </button>
                        </div>
                      ) : (
                        <button className="p-2 text-slate-400 hover:text-[#630ed4] transition-colors">
                          <span className="material-symbols-outlined">more_vert</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-6 flex items-center justify-between border-t border-slate-100/50" style={{ backgroundColor: 'rgba(248,250,252,0.3)' }}>
          <p className="text-xs font-mono text-slate-500">
            Showing {total === 0 ? 0 : (page - 1) * perPage + 1} to {Math.min(page * perPage, total)} of {total.toLocaleString()} transactions
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={page === 1}
              onClick={() => onPageChange(page - 1)}
              className="w-9 h-9 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-lg">chevron_left</span>
            </button>
            {pageNumbers.map((n) => (
              <button
                key={n}
                onClick={() => onPageChange(n)}
                className={`w-9 h-9 flex items-center justify-center rounded-lg font-bold text-xs transition-all ${
                  page === n ? 'bg-[#630ed4] text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {n}
              </button>
            ))}
            {totalPages > 3 && (
              <>
                <span className="text-slate-400 px-1 font-bold">...</span>
                <button
                  onClick={() => onPageChange(totalPages)}
                  className="w-9 h-9 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition-all"
                >
                  {totalPages}
                </button>
              </>
            )}
            <button
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="w-9 h-9 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-all disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-lg">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal — stitch pattern from admin_builder_confirmation_modals */}
      {confirm.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-[#151c27]/40 backdrop-blur-sm"
            onClick={() => !loading && setConfirm((s) => ({ ...s, open: false }))}
          />
          {/* Modal */}
          <div className="relative w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col" style={{ background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)' }}>
            {/* Header */}
            <div
              className="p-8 flex flex-col items-center text-center"
              style={{ backgroundColor: isApprove ? 'rgba(209,250,229,0.3)' : 'rgba(254,226,226,0.3)' }}
            >
              <div
                className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
                  isApprove ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
              >
                <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                  {isApprove ? 'check_circle' : 'cancel'}
                </span>
              </div>
              <h2 className="text-2xl font-extrabold text-[#151c27] tracking-tight">
                {isApprove ? 'Approve transfer?' : 'Reject transfer?'}
              </h2>
              <p className="mt-2 text-[#4a4455] text-sm leading-relaxed px-4">
                {isApprove
                  ? 'This will activate the subscription and mark the payment as completed.'
                  : 'This will cancel the subscription and mark the payment as failed.'}
              </p>
              {/* Transaction detail pill */}
              <div className="mt-4 flex items-center gap-3 bg-white/80 rounded-xl px-4 py-2.5 border border-slate-100 shadow-sm">
                <span className="material-symbols-outlined text-slate-400 text-lg">account_balance</span>
                <div className="text-left">
                  <p className="text-xs font-mono text-[#630ed4] font-bold">{confirm.txRef}</p>
                  <p className="text-[10px] text-slate-500">{confirm.userName} · {confirm.amount}</p>
                </div>
              </div>
            </div>
            {/* Actions */}
            <div className="p-6 bg-white flex gap-3">
              <button
                onClick={() => setConfirm((s) => ({ ...s, open: false }))}
                disabled={loading}
                className="flex-1 py-3 text-sm font-bold text-[#4a4455] hover:bg-[#f0f3ff] rounded-xl transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={loading}
                className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all active:scale-95 disabled:opacity-60 ${
                  isApprove
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700'
                    : 'bg-[#ba1a1a] text-white shadow-lg shadow-rose-600/20 hover:bg-rose-800'
                }`}
              >
                {loading ? 'Processing...' : isApprove ? 'Approve Payment' : 'Reject Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
