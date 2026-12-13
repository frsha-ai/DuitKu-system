import React, { useMemo, useRef, useState } from 'react';
import { formatDisplayDate, formatMYR } from '../data/i18n';
import { AccountItem, TransactionItem, TransactionType } from '../types';

interface TransactionsViewProps {
  ownerId: string;
  transactions: TransactionItem[];
  accounts: AccountItem[];
  isViewer: boolean;
  onOpenQuickAdd: () => void;
  onTrashToggle: (ids: string[], trash: boolean) => Promise<void>;
  onDeletePermanent: (ids: string[]) => Promise<void>;
  onImportTransactions: (txns: TransactionItem[]) => Promise<void>;
}

type FilterTab = 'all' | 'expense' | 'income' | 'transfer' | 'trash';

function getCategoryBadge(category: string, type: TransactionType): string {
  if (type === 'income') {
    return 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container';
  }
  if (type === 'transfer') {
    return 'bg-light-tertiary-container text-light-on-tertiary-container';
  }
  if (category.includes('Health')) {
    return 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
  }
  if (category.includes('Zakat')) {
    return 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
  }
  return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  ownerId,
  transactions,
  accounts,
  isViewer,
  onOpenQuickAdd,
  onTrashToggle,
  onDeletePermanent,
  onImportTransactions,
}) => {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const nonTrashedCount = useMemo(
    () => transactions.filter((t) => !t.isTrashed).length,
    [transactions],
  );
  const trashedCount = useMemo(
    () => transactions.filter((t) => t.isTrashed).length,
    [transactions],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (activeTab === 'trash') {
        if (!tx.isTrashed) return false;
      } else {
        if (tx.isTrashed) return false;
        if (activeTab !== 'all' && tx.type !== activeTab) return false;
      }
      if (!q) return true;
      return (
        tx.payee.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.accountName.toLowerCase().includes(q) ||
        tx.notes.toLowerCase().includes(q)
      );
    });
  }, [transactions, activeTab, search]);

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((tx) => selectedIds.includes(tx.id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((tx) => tx.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleExportCsv = () => {
    const headers = ['Date', 'Type', 'Payee', 'Category', 'Account', 'Amount MYR', 'LHDN Relief'];
    const rows = filtered.map((tx) => [
      tx.date,
      tx.type,
      `"${tx.payee.replace(/"/g, '""')}"`,
      `"${tx.category.replace(/"/g, '""')}"`,
      `"${tx.accountName.replace(/"/g, '""')}"`,
      (tx.amountSen / 100).toFixed(2),
      tx.lhdnCategory,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `duitku-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusNote(`Exported ${filtered.length} transactions to CSV.`);
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setStatusNote('CSV file needs a header row and at least one transaction row.');
        return;
      }
      const defaultAcc = accounts[0];
      const parsed: TransactionItem[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        if (cols.length < 3) continue;
        const rawDate = /^\d{4}-\d{2}-\d{2}$/.test(cols[0]) ? cols[0] : '2026-12-13';
        const rawType = (['expense', 'income', 'transfer'].includes(cols[1]?.toLowerCase())
          ? cols[1].toLowerCase()
          : 'expense') as TransactionType;
        const payee = cols[2] || 'Imported Merchant';
        const category = cols[3] || 'Food & Groceries';
        const accName = cols[4] || defaultAcc?.name || 'Maybank Savings';
        const amt = parseFloat(cols[5] || '10') || 10;
        parsed.push({
          id: `txn_csv_${Date.now()}_${i}`,
          ownerId,
          type: rawType,
          amountSen: Math.max(100, Math.round(Math.abs(amt) * 100)),
          payee,
          category,
          accountId: defaultAcc?.id ?? 'acc_maybank_savings',
          accountName: accName,
          toAccountId: '',
          toAccountName: '',
          date: rawDate,
          notes: 'Imported via CSV',
          sstSen: 0,
          lhdnCategory: 'none',
          receiptExtracted: false,
          isTrashed: false,
          isDemo: false,
        });
      }
      if (parsed.length > 0) {
        await onImportTransactions(parsed);
        setStatusNote(`Imported ${parsed.length} transactions from CSV.`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          {!isViewer && (
            <>
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  upload_file
                </span>
                <span>Import CSV</span>
              </button>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleImportCsv}
                className="hidden"
              />
            </>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">download</span>
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              picture_as_pdf
            </span>
            <span>Print PDF</span>
          </button>
        </div>

        {!isViewer && (
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm font-label text-label-lg"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
            <span>Quick Add</span>
          </button>
        )}
      </div>

      {statusNote && (
        <div className="rounded-lg bg-light-secondary-container/80 dark:bg-dark-secondary-container/80 text-light-on-secondary-container dark:text-dark-on-secondary-container px-gutter-md py-gutter-xs font-label text-label-sm flex items-center justify-between">
          <span>{statusNote}</span>
          <button type="button" onClick={() => setStatusNote(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="relative flex-1 min-w-64">
            <span
              className="material-symbols-outlined absolute left-gutter-md top-2.5 text-light-on-surface-variant dark:text-dark-on-surface-variant pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Pelita, Grab, Jaya Grocer, TNB..."
              className="w-full rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
            />
          </div>
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {(
              [
                { id: 'all', label: `All (${nonTrashedCount})` },
                { id: 'expense', label: 'Expense' },
                { id: 'income', label: 'Income' },
                { id: 'transfer', label: 'Transfer' },
                { id: 'trash', label: `Trash (${trashedCount}) (30-day restore)` },
              ] as Array<{ id: FilterTab; label: string }>
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSelectedIds([]);
                  }}
                  className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors duration-120 ${
                    active
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {selectedIds.length > 0 && !isViewer && (
          <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant/40">
            <span className="font-label text-label-md tabular-nums">
              {selectedIds.length} selected
            </span>
            <div className="flex items-center gap-gutter-sm">
              {activeTab === 'trash' ? (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      await onTrashToggle(selectedIds, false);
                      setSelectedIds([]);
                    }}
                    className="px-gutter-md py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"
                  >
                    Restore Selected
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeletePermanent(selectedIds);
                      setSelectedIds([]);
                    }}
                    className="px-gutter-md py-1 rounded-full bg-light-error text-light-on-error font-label text-label-sm"
                  >
                    Delete Forever
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    await onTrashToggle(selectedIds, true);
                    setSelectedIds([]);
                  }}
                  className="px-gutter-md py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm"
                >
                  Move to Trash
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Transactions Table */}
      <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/60">
                <th className="p-gutter-md w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all transactions"
                    className="rounded-sm border-light-outline-variant text-light-primary"
                  />
                </th>
                <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Date
                </th>
                <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Payee / Merchant
                </th>
                <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Category
                </th>
                <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Account
                </th>
                <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                  Amount (MYR)
                </th>
                {!isViewer && (
                  <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Action
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/30 dark:divide-dark-outline-variant/30">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={isViewer ? 6 : 7} className="p-gutter-xl text-center">
                    <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      No transactions match your filter
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      Try clearing your search or adding a new transaction.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const amountText =
                    tx.type === 'income'
                      ? formatMYR(tx.amountSen, true)
                      : tx.type === 'transfer'
                        ? formatMYR(tx.amountSen)
                        : formatMYR(-tx.amountSen, true);
                  const amountColor =
                    tx.type === 'income'
                      ? 'text-light-success dark:text-dark-success'
                      : tx.type === 'transfer'
                        ? 'text-light-tertiary dark:text-dark-tertiary'
                        : 'text-light-error dark:text-dark-error';

                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-light-surface-container-low/50 dark:hover:bg-dark-surface-container-high/50"
                    >
                      <td className="p-gutter-md">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(tx.id)}
                          onChange={() => toggleRow(tx.id)}
                          aria-label={`Select ${tx.payee}`}
                          className="rounded-sm border-light-outline-variant text-light-primary"
                        />
                      </td>
                      <td className="p-gutter-md font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums whitespace-nowrap">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td className="p-gutter-md">
                        <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface block">
                          {tx.payee}
                        </span>
                        {(tx.lhdnCategory !== 'none' || tx.sstSen > 0) && (
                          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {tx.lhdnCategory !== 'none' ? `LHDN: ${tx.lhdnCategory}` : ''}
                            {tx.lhdnCategory !== 'none' && tx.sstSen > 0 ? ' • ' : ''}
                            {tx.sstSen > 0 ? `SST ${formatMYR(tx.sstSen)}` : ''}
                          </span>
                        )}
                      </td>
                      <td className="p-gutter-md">
                        <span
                          className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm whitespace-nowrap ${getCategoryBadge(
                            tx.category,
                            tx.type,
                          )}`}
                        >
                          {tx.category}
                        </span>
                      </td>
                      <td className="p-gutter-md font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {tx.type === 'transfer'
                          ? `${tx.accountName} → ${tx.toAccountName}`
                          : tx.accountName}
                      </td>
                      <td
                        className={`p-gutter-md font-label text-label-lg text-right tabular-nums whitespace-nowrap ${amountColor}`}
                      >
                        {amountText}
                      </td>
                      {!isViewer && (
                        <td className="p-gutter-md text-right whitespace-nowrap">
                          {tx.isTrashed ? (
                            <button
                              type="button"
                              onClick={() => onTrashToggle([tx.id], false)}
                              className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                            >
                              Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onTrashToggle([tx.id], true)}
                              className="font-label text-label-sm text-light-error dark:text-dark-error hover:underline"
                            >
                              Trash
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
};
