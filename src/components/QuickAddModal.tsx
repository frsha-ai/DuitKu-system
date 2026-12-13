import React, { useRef, useState } from 'react';
import { formatMYR } from '../data/i18n';
import { AccountItem, LhdnCategory, ReceiptExtractionResult, TransactionItem, TransactionType } from '../types';

interface QuickAddModalProps {
  ownerId: string;
  accounts: AccountItem[];
  initialScanMode: boolean;
  onClose: () => void;
  onSave: (txn: TransactionItem) => Promise<void>;
}

const QUICK_CATEGORIES = [
  { label: 'Mamak & Kopitiam', icon: 'restaurant' },
  { label: 'Grab / Transit', icon: 'directions_car' },
  { label: 'Food & Groceries', icon: 'shopping_basket' },
  { label: 'Zakat & Sedekah', icon: 'volunteer_activism' },
  { label: 'Healthcare', icon: 'medical_services' },
  { label: 'Toll & Parking', icon: 'toll' },
  { label: 'Utilities (TNB & Unifi)', icon: 'bolt' },
  { label: 'Shopping', icon: 'shopping_bag' },
  { label: 'Lifestyle & Books', icon: 'menu_book' },
  { label: 'Salary', icon: 'payments' },
];

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  ownerId,
  accounts,
  initialScanMode,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('12.50');
  const [payee, setPayee] = useState('Restoran Pelita Nasi Kandar');
  const [category, setCategory] = useState('Mamak & Kopitiam');
  const [accountId, setAccountId] = useState(
    accounts.find((a) => a.provider === 'TNG')?.id ?? accounts[0]?.id ?? 'acc_tng',
  );
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id ?? accounts[0]?.id ?? '');
  const [date, setDate] = useState('2026-12-13');
  const [nlText, setNlText] = useState('Makan tengah hari RM12.50 guna TNG');
  const [sstSen, setSstSen] = useState(71);
  const [lhdnCategory, setLhdnCategory] = useState<LhdnCategory>('none');
  const [confidence, setConfidence] = useState<number>(96);
  const [extractedPreview, setExtractedPreview] = useState<string>(
    'Extracted: Restoran Pelita Nasi Kandar • 02/12/2026 • SST 6% (RM 0.71)',
  );
  const [receiptExtracted, setReceiptExtracted] = useState(initialScanMode);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const amountNum = parseFloat(amountStr.replace(/[^0-9.]/g, '')) || 0;
  const amountSen = Math.max(0, Math.round(amountNum * 100));

  const applyExtraction = (res: ReceiptExtractionResult) => {
    setPayee(res.payee || 'Receipt Merchant');
    setAmountStr(((res.amountSen || 0) / 100).toFixed(2));
    if (res.date && /^\d{4}-\d{2}-\d{2}$/.test(res.date)) setDate(res.date);
    if (res.category) setCategory(res.category);
    if (res.accountName) {
      const matched = accounts.find((a) =>
        a.name.toLowerCase().includes(res.accountName.toLowerCase()) ||
        res.accountName.toLowerCase().includes(a.provider.toLowerCase()),
      );
      if (matched) setAccountId(matched.id);
    }
    setSstSen(res.sstSen || 0);
    setLhdnCategory(res.lhdnCategory || 'none');
    setConfidence(res.confidence || 92);
    setReceiptExtracted(true);
    setExtractedPreview(
      `Extracted: ${res.payee} • ${res.date} • SST (RM ${((res.sstSen || 0) / 100).toFixed(2)})`,
    );
  };

  const runGeminiExtract = async (payload: { textInput?: string; imageBase64?: string; mimeType?: string }) => {
    setIsScanning(true);
    setScanError(null);
    try {
      const resp = await fetch('/api/gemini/receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          accounts: accounts.map((a) => a.name),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Receipt scan failed.');
      }
      applyExtraction(data as ReceiptExtractionResult);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to scan receipt.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      void runGeminiExtract({ imageBase64: base64, mimeType: file.type || 'image/jpeg' });
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (amountSen <= 0) {
      setScanError('Please enter an amount greater than RM 0.00.');
      return;
    }
    setSaving(true);
    try {
      const srcAcc = accounts.find((a) => a.id === accountId) ?? accounts[0];
      const dstAcc = accounts.find((a) => a.id === toAccountId);
      const txn: TransactionItem = {
        id: `txn_${Date.now()}`,
        ownerId,
        type,
        amountSen,
        payee: payee.trim() || category,
        category: type === 'transfer' ? 'Transfer' : category,
        accountId: srcAcc?.id ?? 'acc_default',
        accountName: srcAcc?.name ?? 'Account',
        toAccountId: type === 'transfer' ? dstAcc?.id ?? '' : '',
        toAccountName: type === 'transfer' ? dstAcc?.name ?? '' : '',
        date,
        notes: nlText.trim(),
        sstSen,
        lhdnCategory,
        receiptExtracted,
        isTrashed: false,
        isDemo: false,
      };
      await onSave(txn);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-gutter-md overflow-y-auto">
      <div className="w-full max-w-lg rounded-xl bg-light-background dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-2xl p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md my-auto">
        {/* Top Contextual Header */}
        <header className="flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Add"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">close</span>
          </button>
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Quick Add Transaction
          </h2>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary"
          >
            <span className="material-symbols-outlined text-label-md" aria-hidden="true">
              document_scanner
            </span>
            <span className="font-label text-label-sm">Scan</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </header>

        {/* Type Switcher */}
        <div className="grid grid-cols-3 gap-gutter-xs rounded-full bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/75 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-xs">
          {(['expense', 'income', 'transfer'] as TransactionType[]).map((t) => {
            const active = type === t;
            const activeClass =
              t === 'expense'
                ? 'bg-light-error text-light-on-error'
                : t === 'income'
                  ? 'bg-light-success text-light-on-success'
                  : 'bg-light-tertiary text-light-on-tertiary';
            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setType(t);
                  if (t === 'income') setCategory('Salary');
                  else if (t === 'expense' && category === 'Salary') setCategory('Mamak & Kopitiam');
                }}
                className={`py-gutter-xs rounded-full font-label text-label-md capitalize transition-colors duration-120 ${
                  active ? activeClass : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>

        {/* Amount Display (MYR) */}
        <section className="rounded-xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/70 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-md text-center flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Amount (MYR)
          </span>
          <div className="flex items-baseline justify-center gap-gutter-xs">
            <span className="font-headline text-title-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
              RM
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              aria-label="Amount in Malaysian Ringgit"
              className="w-40 bg-transparent border-none text-center font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums focus:ring-0 outline-none p-0"
            />
          </div>
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            Stored as integer sen: {amountSen}
          </span>
        </section>

        {/* Gemini AI Receipt & Natural-Language Extraction Preview */}
        <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/60 border border-light-tertiary/40 dark:border-dark-tertiary/40 p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs text-light-tertiary dark:text-dark-tertiary">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                auto_awesome
              </span>
              <span className="font-label text-label-md">Gemini Receipt Scan</span>
            </div>
            <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container">
              <span className="font-label text-label-sm tabular-nums">{confidence}% match</span>
            </span>
          </div>
          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
            {extractedPreview}
          </p>
          <div className="flex items-center gap-gutter-xs">
            <input
              type="text"
              value={nlText}
              onChange={(e) => setNlText(e.target.value)}
              aria-label="Natural language transaction entry"
              className="flex-1 rounded-md bg-light-surface-container-low/80 dark:bg-dark-surface-container/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 px-gutter-sm py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface"
            />
            <button
              type="button"
              disabled={isScanning}
              onClick={() => runGeminiExtract({ textInput: nlText })}
              className="px-gutter-sm py-gutter-xs rounded-md bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary font-label text-label-sm whitespace-nowrap disabled:opacity-50"
            >
              {isScanning ? 'Parsing...' : 'Parse AI'}
            </button>
          </div>
          {scanError && (
            <p className="font-body text-body-sm text-light-error dark:text-dark-error">{scanError}</p>
          )}
        </section>

        {/* Payee, Date & LHDN Tag */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xs">
          <label className="flex flex-col gap-1 sm:col-span-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Payee
            </span>
            <input
              type="text"
              value={payee}
              onChange={(e) => setPayee(e.target.value)}
              className="rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 px-gutter-sm py-1.5 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Date
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 px-gutter-sm py-1.5 text-body-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              LHDN Relief
            </span>
            <select
              value={lhdnCategory}
              onChange={(e) => setLhdnCategory(e.target.value as LhdnCategory)}
              className="rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 px-gutter-sm py-1.5 text-body-sm"
            >
              <option value="none">None</option>
              <option value="lifestyle">Lifestyle</option>
              <option value="epf_insurance">EPF / Takaful</option>
              <option value="medical">Medical</option>
              <option value="zakat">Zakat / Fitrah</option>
            </select>
          </label>
        </div>

        {/* Category Selection */}
        {type !== 'transfer' && (
          <section className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Category (Recent first)
            </span>
            <div className="flex flex-wrap gap-gutter-xs max-h-24 overflow-y-auto">
              {QUICK_CATEGORIES.map((c) => {
                const active = category === c.label;
                return (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => setCategory(c.label)}
                    className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full transition-colors duration-120 ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                      {c.icon}
                    </span>
                    <span className="font-label text-label-sm">{c.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Account Selection */}
        <section className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
            {type === 'transfer' ? 'From Account' : 'Account / eWallet'}
          </span>
          <div className="grid grid-cols-2 gap-gutter-xs max-h-32 overflow-y-auto">
            {accounts.map((acc) => {
              const active = accountId === acc.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setAccountId(acc.id)}
                  className={`rounded-lg p-gutter-sm text-left flex items-center justify-between transition-colors duration-120 ${
                    active
                      ? 'bg-light-primary-container text-light-on-primary-container'
                      : 'bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="font-label text-label-md block truncate">{acc.name}</span>
                    <span className="font-body text-body-sm tabular-nums block opacity-85">
                      {formatMYR(acc.balanceSen)}
                    </span>
                  </div>
                  {active && (
                    <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                      check_circle
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {type === 'transfer' && (
            <label className="flex flex-col gap-1 mt-gutter-xs">
              <span className="font-label text-label-sm">To Account</span>
              <select
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                className="rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 px-gutter-sm py-1.5 text-body-sm"
              >
                {accounts
                  .filter((a) => a.id !== accountId)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatMYR(a.balanceSen)})
                    </option>
                  ))}
              </select>
            </label>
          )}
        </section>

        {/* Primary Save CTA */}
        <footer className="pt-gutter-xs">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-md hover:bg-light-primary-container transition-colors duration-120 disabled:opacity-50"
          >
            <span className="font-label text-label-lg tabular-nums">
              {saving ? 'Saving...' : `Save ${formatMYR(amountSen)}`}
            </span>
          </button>
        </footer>
      </div>
    </div>
  );
};
