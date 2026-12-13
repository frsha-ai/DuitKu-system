import React, { useMemo, useState } from 'react';
import { formatMYR } from '../data/i18n';
import { SIX_MONTH_CASHFLOW } from '../data/seedData';
import { AccountItem, TransactionItem } from '../types';

interface ReportsViewProps {
  transactions: TransactionItem[];
  accounts: AccountItem[];
  lhdnYear: string;
}

type ReportTab = 'lhdn' | 'monthly' | 'category' | 'account';

export const ReportsView: React.FC<ReportsViewProps> = ({
  transactions,
  accounts,
  lhdnYear,
}) => {
  const [tab, setTab] = useState<ReportTab>('lhdn');

  const activeTxns = useMemo(
    () => transactions.filter((t) => !t.isTrashed),
    [transactions],
  );

  const lhdnStats = useMemo(() => {
    const lifestyleSen = activeTxns
      .filter((t) => t.lhdnCategory === 'lifestyle')
      .reduce((s, t) => s + t.amountSen, 0);
    const epfSen = activeTxns
      .filter((t) => t.lhdnCategory === 'epf_insurance')
      .reduce((s, t) => s + t.amountSen, 0);
    const medicalSen = activeTxns
      .filter((t) => t.lhdnCategory === 'medical')
      .reduce((s, t) => s + t.amountSen, 0);
    const zakatSen = activeTxns
      .filter((t) => t.lhdnCategory === 'zakat')
      .reduce((s, t) => s + t.amountSen, 0);
    const sstSen = activeTxns.reduce((s, t) => s + t.sstSen, 0);
    const taggedCount = activeTxns.filter((t) => t.lhdnCategory !== 'none').length;
    const totalClaimableSen =
      Math.min(250000, lifestyleSen) +
      Math.min(700000, epfSen) +
      Math.min(1000000, medicalSen);

    return {
      lifestyleSen,
      epfSen,
      medicalSen,
      zakatSen,
      sstSen,
      taggedCount,
      totalClaimableSen,
    };
  }, [activeTxns]);

  const categoryTotals = useMemo(() => {
    const map = new Map<string, number>();
    activeTxns
      .filter((t) => t.type === 'expense')
      .forEach((t) => map.set(t.category, (map.get(t.category) ?? 0) + t.amountSen));
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [activeTxns]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-xs">
          {(
            [
              { id: 'lhdn', label: 'LHDN Tax Relief' },
              { id: 'monthly', label: 'Monthly Summary' },
              { id: 'category', label: 'Category Report' },
              { id: 'account', label: 'Account Report' },
            ] as Array<{ id: ReportTab; label: string }>
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors duration-120 ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm font-label text-label-lg"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            picture_as_pdf
          </span>
          <span>Export Tax Summary (PDF)</span>
        </button>
      </div>

      {tab === 'lhdn' && (
        <>
          <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Total Claimable Relief Tagged
              </span>
              <p className="font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
                {formatMYR(lhdnStats.totalClaimableSen)}
              </p>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Across {lhdnStats.taggedCount} receipt-backed transactions
              </span>
            </article>
            <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Zakat &amp; Fitrah Rebate
              </span>
              <p className="font-headline text-headline-lg text-light-success dark:text-dark-success tabular-nums">
                {formatMYR(lhdnStats.zakatSen)}
              </p>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                100% tax rebate eligible
              </span>
            </article>
            <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col justify-between gap-gutter-sm">
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                SST Paid (Extracted)
              </span>
              <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {formatMYR(lhdnStats.sstSen)}
              </p>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Auto-captured via Gemini Receipt Scan
              </span>
            </article>
          </section>

          <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                LHDN Relief Categories (Configurable Limits)
              </h2>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Assessment Year {lhdnYear}
              </span>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {[
                {
                  label: 'Lifestyle (Books, Internet, Electronics)',
                  claimedSen: lhdnStats.lifestyleSen,
                  capSen: 250000,
                  bar: 'bg-light-primary dark:bg-dark-primary',
                },
                {
                  label: 'EPF / KWSP & Life Insurance / Takaful',
                  claimedSen: lhdnStats.epfSen,
                  capSen: 700000,
                  bar: 'bg-light-secondary dark:bg-dark-secondary',
                },
                {
                  label: "Medical & Parents' Medical",
                  claimedSen: lhdnStats.medicalSen,
                  capSen: 1000000,
                  bar: 'bg-light-tertiary dark:bg-dark-tertiary',
                },
              ].map((row) => {
                const pct = Math.min(100, Math.round((row.claimedSen / row.capSen) * 100));
                return (
                  <div key={row.label} className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                        {row.label}
                      </span>
                      <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {formatMYR(row.claimedSen)} / {formatMYR(row.capSen)}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-highest overflow-hidden">
                      <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${row.bar}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {tab === 'monthly' && (
        <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg">6-Month Cashflow Summary (2026)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant/40">
                  <th className="p-gutter-sm font-label text-label-md">Month</th>
                  <th className="p-gutter-sm font-label text-label-md text-right">Income</th>
                  <th className="p-gutter-sm font-label text-label-md text-right">Expense</th>
                  <th className="p-gutter-sm font-label text-label-md text-right">Net Retained</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/30">
                {SIX_MONTH_CASHFLOW.map((m) => (
                  <tr key={m.month}>
                    <td className="p-gutter-sm font-title text-title-md">{m.month} 2026</td>
                    <td className="p-gutter-sm font-label text-label-md text-right text-light-success dark:text-dark-success tabular-nums">
                      {formatMYR(m.incomeSen, true)}
                    </td>
                    <td className="p-gutter-sm font-label text-label-md text-right text-light-error dark:text-dark-error tabular-nums">
                      {formatMYR(-m.expenseSen, true)}
                    </td>
                    <td className="p-gutter-sm font-label text-label-md text-right tabular-nums">
                      {formatMYR(m.incomeSen - m.expenseSen)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'category' && (
        <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg">All Expense Categories (YA 2026)</h2>
          <div className="flex flex-col gap-gutter-sm">
            {categoryTotals.map(([cat, total]) => (
              <div
                key={cat}
                className="flex items-center justify-between py-gutter-xs border-b border-light-outline-variant/25"
              >
                <span className="font-body text-body-md">{cat}</span>
                <span className="font-label text-label-lg tabular-nums">{formatMYR(total)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'account' && (
        <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 p-gutter-lg flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg">Account Balances &amp; Activity</h2>
          <div className="flex flex-col gap-gutter-sm">
            {accounts.map((acc) => {
              const count = activeTxns.filter((t) => t.accountId === acc.id).length;
              return (
                <div
                  key={acc.id}
                  className="flex items-center justify-between py-gutter-xs border-b border-light-outline-variant/25"
                >
                  <div>
                    <span className="font-title text-title-md block">{acc.name}</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {acc.subtitle} • {count} transactions
                    </span>
                  </div>
                  <span className="font-label text-label-lg tabular-nums">
                    {formatMYR(acc.balanceSen)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
};
