import React, { useMemo, useState } from 'react';
import { formatMYR } from '../data/i18n';
import { AccountItem, AccountType, ColorVariant } from '../types';

interface AccountsViewProps {
  ownerId: string;
  accounts: AccountItem[];
  isViewer: boolean;
  onAddAccount: (account: AccountItem) => Promise<void>;
  onTransferFunds: (params: {
    fromAccountId: string;
    toAccountId: string;
    amountSen: number;
    notes: string;
  }) => Promise<void>;
}

function getIconBoxClasses(variant: ColorVariant): string {
  switch (variant) {
    case 'primary':
      return 'bg-light-primary-container text-light-on-primary-container';
    case 'secondary':
      return 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container';
    case 'tertiary':
      return 'bg-light-tertiary-container text-light-on-tertiary-container';
    case 'error':
      return 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container';
    case 'warning':
      return 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container';
    default:
      return 'bg-light-surface-container-high dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface';
  }
}

export const AccountsView: React.FC<AccountsViewProps> = ({
  ownerId,
  accounts,
  isViewer,
  onAddAccount,
  onTransferFunds,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newProvider, setNewProvider] = useState('Maybank');
  const [newType, setNewType] = useState<AccountType>('bank');
  const [newBalance, setNewBalance] = useState('1000.00');
  const [newLimit, setNewLimit] = useState('0');

  const [fromId, setFromId] = useState(accounts[0]?.id ?? '');
  const [toId, setToId] = useState(accounts[1]?.id ?? accounts[0]?.id ?? '');
  const [transferAmt, setTransferAmt] = useState('300.00');
  const [transferNotes, setTransferNotes] = useState('Monthly transfer');
  const [busy, setBusy] = useState(false);

  const totalNetWorthSen = useMemo(
    () => accounts.filter((a) => a.includeInNetWorth).reduce((s, a) => s + a.balanceSen, 0),
    [accounts],
  );
  const totalCreditLimitSen = useMemo(
    () => accounts.filter((a) => a.type === 'credit').reduce((s, a) => s + a.creditLimitSen, 0),
    [accounts],
  );
  const creditUsedSen = useMemo(
    () =>
      accounts
        .filter((a) => a.type === 'credit' && a.balanceSen < 0)
        .reduce((s, a) => s + Math.abs(a.balanceSen), 0),
    [accounts],
  );

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    try {
      const balSen = Math.round((parseFloat(newBalance) || 0) * 100);
      const limSen = newType === 'credit' ? Math.max(0, Math.round((parseFloat(newLimit) || 0) * 100)) : 0;
      await onAddAccount({
        id: `acc_${Date.now()}`,
        ownerId,
        name: newName.trim(),
        provider: newProvider.trim() || 'Bank',
        subtitle:
          newType === 'credit'
            ? `Limit ${formatMYR(limSen)} • Statement 5th`
            : `${newType === 'ewallet' ? 'eWallet' : 'Bank'} • ${newProvider}`,
        type: newType,
        balanceSen: balSen,
        creditLimitSen: limSen,
        includeInNetWorth: true,
        icon:
          newType === 'ewallet'
            ? 'qr_code_2'
            : newType === 'credit'
              ? 'credit_card'
              : newType === 'savings'
                ? 'savings'
                : newType === 'cash'
                  ? 'payments'
                  : 'account_balance',
        colorVariant:
          newType === 'ewallet'
            ? 'tertiary'
            : newType === 'savings'
              ? 'secondary'
              : newType === 'credit'
                ? 'neutral'
                : 'primary',
        isDemo: false,
      });
      setNewName('');
      setShowAddModal(false);
    } finally {
      setBusy(false);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    const sen = Math.round((parseFloat(transferAmt) || 0) * 100);
    if (!fromId || !toId || fromId === toId || sen <= 0) return;
    setBusy(true);
    try {
      await onTransferFunds({
        fromAccountId: fromId,
        toAccountId: toId,
        amountSen: sen,
        notes: transferNotes,
      });
      setShowTransferModal(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!isViewer && (
        <div className="flex items-center justify-end gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              setFromId(accounts[0]?.id ?? '');
              setToId(accounts[1]?.id ?? accounts[0]?.id ?? '');
              setShowTransferModal(true);
            }}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">swap_horiz</span>
            <span>Transfer Funds</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm font-label text-label-lg"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
            <span>Add Account</span>
          </button>
        </div>
      )}

      {/* Net Worth Banner */}
      <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant block">
            Total Net Worth ({accounts.length} Active Accounts)
          </span>
          <p className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatMYR(totalNetWorthSen)}
          </p>
        </div>
        <div className="text-left sm:text-right">
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
            Credit Limit Available
          </span>
          <span className="font-title text-title-lg text-light-primary dark:text-dark-primary tabular-nums block">
            {formatMYR(Math.max(0, totalCreditLimitSen - creditUsedSen))} (
            {totalCreditLimitSen > 0 ? Math.round((creditUsedSen / totalCreditLimitSen) * 100) : 0}% used)
          </span>
        </div>
      </section>

      {/* Accounts Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
        {accounts.map((acc) => {
          const pillLabel =
            acc.type === 'credit'
              ? 'Due 25th'
              : acc.type === 'ewallet'
                ? 'eWallet'
                : 'In Net Worth';
          const pillClass =
            acc.type === 'credit'
              ? 'bg-light-surface-container-high dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface'
              : 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container';
          return (
            <article
              key={acc.id}
              className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col justify-between gap-gutter-md"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center justify-center w-10 h-10 rounded-md ${getIconBoxClasses(
                    acc.colorVariant,
                  )}`}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {acc.icon}
                  </span>
                </span>
                <span className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${pillClass}`}>
                  {pillLabel}
                </span>
              </div>
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {acc.name}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {acc.subtitle}
                </p>
                <p className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums mt-gutter-sm">
                  {formatMYR(acc.balanceSen)}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      {/* Add Account Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-gutter-md">
          <form
            onSubmit={handleCreateAccount}
            className="max-w-md w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/50 p-gutter-lg shadow-xl flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg">Add Malaysian Account</h3>
              <button type="button" onClick={() => setShowAddModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Account Name</span>
              <input
                type="text"
                required
                placeholder="e.g. MAE Wallet, Public Bank"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md"
              />
            </label>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Provider</span>
                <input
                  type="text"
                  value={newProvider}
                  onChange={(e) => setNewProvider(e.target.value)}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Type</span>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as AccountType)}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md"
                >
                  <option value="bank">Bank</option>
                  <option value="savings">Savings / ASB</option>
                  <option value="ewallet">eWallet</option>
                  <option value="cash">Cash</option>
                  <option value="credit">Credit Card</option>
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Balance (RM)</span>
                <input
                  type="number"
                  step="0.01"
                  value={newBalance}
                  onChange={(e) => setNewBalance(e.target.value)}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md tabular-nums"
                />
              </label>
              {newType === 'credit' && (
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Credit Limit (RM)</span>
                  <input
                    type="number"
                    step="100"
                    value={newLimit}
                    onChange={(e) => setNewLimit(e.target.value)}
                    className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md tabular-nums"
                  />
                </label>
              )}
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              {busy ? 'Saving...' : 'Save Account'}
            </button>
          </form>
        </div>
      )}

      {/* Transfer Funds Modal */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-gutter-md">
          <form
            onSubmit={handleTransfer}
            className="max-w-md w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/50 p-gutter-lg shadow-xl flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg">Transfer Funds (MYR)</h3>
              <button type="button" onClick={() => setShowTransferModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">From Account</span>
              <select
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({formatMYR(a.balanceSen)})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">To Account</span>
              <select
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md"
              >
                {accounts
                  .filter((a) => a.id !== fromId)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatMYR(a.balanceSen)})
                    </option>
                  ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Amount (RM)</span>
              <input
                type="number"
                step="0.01"
                min="1"
                value={transferAmt}
                onChange={(e) => setTransferAmt(e.target.value)}
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Note</span>
              <input
                type="text"
                value={transferNotes}
                onChange={(e) => setTransferNotes(e.target.value)}
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md"
              />
            </label>
            <button
              type="submit"
              disabled={busy || fromId === toId}
              className="w-full py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg disabled:opacity-50"
            >
              {busy ? 'Transferring...' : 'Confirm Transfer'}
            </button>
          </form>
        </div>
      )}
    </>
  );
};
