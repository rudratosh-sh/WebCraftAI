'use client';

interface Transaction {
  id: number;
  transactionId: string;
  createdAt: string;
  amount: string;
  status: string;
  type: string;
  plan?: {
    name: string;
  } | null;
}

interface TransactionTableProps {
  transactions: Transaction[];
  onLoadMore: () => void;
  hasMore: boolean;
  isLoadingMore: boolean;
  onDownloadInvoice: (transactionId: string) => void;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatAmount(amount: string): string {
  const num = parseFloat(amount);
  return isNaN(num) ? amount : `$${num.toFixed(2)}`;
}

function getDescription(tx: Transaction): { title: string; invoice: string } {
  const planName = tx.plan?.name ?? 'Subscription';
  const title = tx.type === 'addon' ? 'Credit Add-on' : `${planName}`;
  const invoice = `Invoice #WC-${tx.transactionId.slice(-5).toUpperCase()}`;
  return { title, invoice };
}

export function TransactionTable({
  transactions,
  onLoadMore,
  hasMore,
  isLoadingMore,
  onDownloadInvoice,
}: TransactionTableProps) {
  if (transactions.length === 0) {
    return (
      <div className="bg-surface-container-lowest rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-16 text-center">
          <span className="material-symbols-outlined text-5xl text-slate-300 mb-3 block">receipt_long</span>
          <p className="text-slate-400 text-sm font-medium">No transactions yet</p>
          <p className="text-slate-300 text-xs mt-1">Your payment history will appear here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface-container-lowest rounded-2xl overflow-hidden shadow-sm">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-surface-container-low/50">
            <th className="px-6 py-4 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Date</th>
            <th className="px-6 py-4 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Description</th>
            <th className="px-6 py-4 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Amount</th>
            <th className="px-6 py-4 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Status</th>
            <th className="px-6 py-4 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {transactions.map((tx) => {
            const { title, invoice } = getDescription(tx);
            const isPaid = tx.status === 'completed';
            return (
              <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-5 text-sm font-medium text-slate-600">
                  {formatDate(tx.createdAt)}
                </td>
                <td className="px-6 py-5">
                  <p className="text-sm font-bold text-slate-900">{title}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{invoice}</p>
                </td>
                <td className="px-6 py-5 text-sm font-bold text-slate-900">
                  {formatAmount(tx.amount)}
                </td>
                <td className="px-6 py-5">
                  {isPaid ? (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black uppercase tracking-tight">
                      <span className="w-1 h-1 rounded-full bg-emerald-600" />
                      Paid
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-tight">
                      <span className="w-1 h-1 rounded-full bg-amber-600" />
                      {tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                    </span>
                  )}
                </td>
                <td className="px-6 py-5 text-right">
                  {isPaid && (
                    <button
                      onClick={() => onDownloadInvoice(tx.transactionId)}
                      className="inline-flex items-center gap-1.5 text-primary text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <span className="material-symbols-outlined text-lg">download</span>
                      Download invoice
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="px-6 py-4 bg-slate-50/50 flex justify-center">
        {hasMore ? (
          <button
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest hover:text-primary transition-colors disabled:opacity-50"
          >
            {isLoadingMore ? 'Loading...' : 'Load More Transactions'}
          </button>
        ) : (
          <p className="text-[10px] font-mono text-slate-300 uppercase tracking-widest">
            All transactions loaded
          </p>
        )}
      </div>
    </div>
  );
}
