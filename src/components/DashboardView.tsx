import React, { useMemo, useState } from 'react';
import { formatDisplayDate, formatMYR, TRANSLATIONS } from '../data/i18n';
import { SIX_MONTH_CASHFLOW } from '../data/seedData';
import {
  AccountItem,
  AppView,
  BudgetItem,
  DatePreset,
  Language,
  TransactionItem,
  UserProfile,
} from '../types';

interface DashboardViewProps {
  profile: UserProfile;
  language: Language;
  accounts: AccountItem[];
  transactions: TransactionItem[];
  budgets: BudgetItem[];
  isViewer: boolean;
  onNavigate: (view: AppView) => void;
  onOpenQuickAdd: (scanMode?: boolean) => void;
}

function getCategoryStyle(category: string, type: TransactionItem['type']): {
  bg: string;
  text: string;
  icon: string;
} {
  if (type === 'transfer') {
    return {
      bg: 'bg-light-tertiary-container/80 dark:bg-dark-tertiary-container/60',
      text: 'text-light-on-tertiary-container dark:text-dark-on-tertiary-container',
      icon: 'swap_horiz',
    };
  }
  if (type === 'income') {
    return {
      bg: 'bg-light-secondary-container/80 dark:bg-dark-secondary-container/60',
      text: 'text-light-on-secondary-container dark:text-dark-on-secondary-container',
      icon: 'payments',
    };
  }
  if (category.includes('Health')) {
    return {
      bg: 'bg-light-error-container/80 dark:bg-dark-error-container/60',
      text: 'text-light-on-error-container dark:text-dark-on-error-container',
      icon: 'medical_services',
    };
  }
  if (category.includes('Toll') || category.includes('Transport')) {
    return {
      bg: 'bg-light-warning-container/80 dark:bg-dark-warning-container/60',
      text: 'text-light-on-warning-container dark:text-dark-on-warning-container',
      icon: 'toll',
    };
  }
  if (category.includes('Zakat')) {
    return {
      bg: 'bg-light-success-container/80 dark:bg-dark-success-container/60',
      text: 'text-light-on-success-container dark:text-dark-on-success-container',
      icon: 'volunteer_activism',
    };
  }
  if (category.includes('Shop')) {
    return {
      bg: 'bg-light-primary-container/20 dark:bg-dark-primary-container/40',
      text: 'text-light-primary dark:text-dark-primary',
      icon: 'shopping_bag',
    };
  }
  if (category.includes('Mamak') || category.includes('Food')) {
    return {
      bg: 'bg-light-warning-container/80 dark:bg-dark-warning-container/60',
      text: 'text-light-on-warning-container dark:text-dark-on-warning-container',
      icon: 'restaurant',
    };
  }
  return {
    bg: 'bg-light-primary-container/20 dark:bg-dark-primary-container/40',
    text: 'text-light-primary dark:text-dark-primary',
    icon: 'receipt_long',
  };
}

function getAccountBadgeClasses(colorVariant: AccountItem['colorVariant']): string {
  switch (colorVariant) {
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

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  language,
  accounts,
  transactions,
  budgets,
  isViewer,
  onNavigate,
  onOpenQuickAdd,
}) => {
  const [datePreset, setDatePreset] = useState<DatePreset>('this_month');
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const t = TRANSLATIONS[language];

  const activeTxns = useMemo(
    () => transactions.filter((tx) => !tx.isTrashed),
    [transactions],
  );

  const filteredTxns = useMemo(() => {
    return activeTxns.filter((tx) => {
      if (datePreset === 'this_month') return tx.date >= '2026-12-01';
      if (datePreset === 'last_month') return tx.date >= '2026-11-01' && tx.date < '2026-12-01';
      if (datePreset === 'last_3_months') return tx.date >= '2026-10-01';
      return tx.date >= '2026-01-01';
    });
  }, [activeTxns, datePreset]);

  const netWorthSen = useMemo(
    () => accounts.filter((a) => a.includeInNetWorth).reduce((sum, a) => sum + a.balanceSen, 0),
    [accounts],
  );

  const periodIncomeSen = useMemo(
    () => filteredTxns.filter((tx) => tx.type === 'income').reduce((sum, tx) => sum + tx.amountSen, 0),
    [filteredTxns],
  );

  const periodExpenseSen = useMemo(
    () => filteredTxns.filter((tx) => tx.type === 'expense').reduce((sum, tx) => sum + tx.amountSen, 0),
    [filteredTxns],
  );

  const retainedSen = periodIncomeSen - periodExpenseSen;
  const savingsRatePct =
    periodIncomeSen > 0 ? Math.max(0, ((periodIncomeSen - periodExpenseSen) / periodIncomeSen) * 100) : 0;

  const topCategories = useMemo(() => {
    const map = new Map<string, number>();
    filteredTxns
      .filter((tx) => tx.type === 'expense')
      .forEach((tx) => {
        const key =
          tx.category === 'Mamak & Kopitiam' ? 'Food & Groceries' : tx.category;
        map.set(key, (map.get(key) ?? 0) + tx.amountSen);
      });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [filteredTxns]);

  const categoryDotColors = [
    'bg-light-primary dark:bg-dark-primary',
    'bg-light-tertiary dark:bg-dark-tertiary',
    'bg-light-warning dark:bg-dark-warning',
    'bg-light-secondary dark:bg-dark-secondary',
    'bg-light-error dark:bg-dark-error',
  ];

  const decExpenseSen = useMemo(
    () =>
      activeTxns
        .filter((tx) => tx.type === 'expense' && tx.date >= '2026-12-01')
        .reduce((sum, tx) => sum + tx.amountSen, 0),
    [activeTxns],
  );

  const overallBudget = budgets.find((b) => b.isOverall) ?? budgets[0];
  const overallCapSen = overallBudget?.limitSen ?? 280000;
  const overallPct = Math.min(100, Math.round((decExpenseSen / overallCapSen) * 100));

  const greetingText =
    language === 'ms'
      ? `Selamat pagi, ${profile.displayName.split(' ')[0]} • Disember 2026 (01/12/2026 – 13/12/2026)`
      : `Good morning, ${profile.displayName.split(' ')[0]} • December 2026 (01/12/2026 – 13/12/2026)`;

  const maxBarSen = 450000;

  return (
    <>
      {/* Mobile Hero & Quick Actions (Matches Duitku_Dashboard__Mobile_.html) */}
      <div className="lg:hidden flex flex-col gap-gutter-md">
        <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Net Worth • Dec 2026
            </span>
            <span className="font-label text-label-sm text-light-success dark:text-dark-success tabular-nums">
              +11.4% vs Nov
            </span>
          </div>
          <p className="font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatMYR(netWorthSen)}
          </p>

          <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
            <div className="rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/60 p-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                Income
              </span>
              <span className="font-label text-label-lg text-light-success dark:text-dark-success tabular-nums block">
                {formatMYR(periodIncomeSen, true)}
              </span>
            </div>
            <div className="rounded-md bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/60 p-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                Expense
              </span>
              <span className="font-label text-label-lg text-light-error dark:text-dark-error tabular-nums block">
                {formatMYR(-periodExpenseSen, true)}
              </span>
            </div>
          </div>
        </section>

        {!isViewer && (
          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={() => onOpenQuickAdd(false)}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
              <span className="font-label text-label-md">{t.btn_quick_add}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickAdd(true)}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 backdrop-blur-xl text-light-primary dark:text-dark-primary border border-light-outline-variant/50 dark:border-dark-outline-variant/50"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                document_scanner
              </span>
              <span className="font-label text-label-md">{t.btn_scan}</span>
            </button>
          </div>
        )}
      </div>

      {/* Desktop Date Preset Bar */}
      <div className="hidden lg:flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {greetingText}
          </p>
        </div>
        <div className="flex items-center gap-gutter-xs bg-light-surface-container-lowest/70 dark:bg-dark-surface-container/70 backdrop-blur-xl border border-light-outline-variant/40 dark:border-dark-outline-variant/40 rounded-full p-gutter-xs">
          {(
            [
              { id: 'this_month', label: 'This month' },
              { id: 'last_month', label: 'Last month' },
              { id: 'last_3_months', label: 'Last 3 months' },
              { id: 'this_year', label: 'This year' },
            ] as Array<{ id: DatePreset; label: string }>
          ).map((preset) => {
            const active = datePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setDatePreset(preset.id)}
                className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors duration-120 ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop Top 4 KPI Glass Cards */}
      <section aria-label="Financial summary" className="hidden lg:grid grid-cols-4 gap-gutter-lg items-stretch">
        <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.kpi_net_worth}
            </h2>
            <span className="material-symbols-outlined text-light-primary dark:text-dark-primary" aria-hidden="true">
              account_balance_wallet
            </span>
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatMYR(netWorthSen)}
            </p>
            <p className="font-body text-body-sm text-light-success dark:text-dark-success tabular-nums flex items-center gap-gutter-xs">
              <span className="material-symbols-outlined text-label-md" aria-hidden="true">trending_up</span>
              <span>+ RM 1,420.50 vs Nov</span>
            </p>
          </div>
        </article>

        <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.kpi_income}
            </h2>
            <span className="material-symbols-outlined text-light-success dark:text-dark-success" aria-hidden="true">
              arrow_downward
            </span>
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-lg text-light-success dark:text-dark-success tabular-nums">
              {formatMYR(periodIncomeSen, true)}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Syarikat Maju Sdn Bhd
            </p>
          </div>
        </article>

        <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.kpi_expense}
            </h2>
            <span className="material-symbols-outlined text-light-error dark:text-dark-error" aria-hidden="true">
              arrow_upward
            </span>
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-lg text-light-error dark:text-dark-error tabular-nums">
              {formatMYR(-periodExpenseSen, true)}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {filteredTxns.length} transactions logged
            </p>
          </div>
        </article>

        <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {t.kpi_savings}
            </h2>
            <span className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary" aria-hidden="true">
              savings
            </span>
          </header>
          <div className="flex flex-col gap-gutter-xs">
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {savingsRatePct.toFixed(1)}%
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {formatMYR(Math.max(0, retainedSen))} retained
            </p>
          </div>
        </article>
      </section>

      {/* Main 12-Col Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left 8 Columns: Charts + Recent Transactions */}
        <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {/* Spending Overview & Top Categories */}
          <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col gap-gutter-lg">
            <header className="flex items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t.section_spending}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Jul – Dec 2026 cashflow and top 5 expense categories
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                View full reports
              </button>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center">
              {/* 6-Month Bar Comparison */}
              <div className="md:col-span-7 flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Income vs Expense (6 months)
                  </span>
                  <div className="flex items-center gap-gutter-md">
                    <span className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="w-2.5 h-2.5 rounded-sm bg-light-secondary dark:bg-dark-secondary" aria-hidden="true" />
                      Income
                    </span>
                    <span className="inline-flex items-center gap-gutter-xs font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <span className="w-2.5 h-2.5 rounded-sm bg-light-primary dark:bg-dark-primary" aria-hidden="true" />
                      Expense
                    </span>
                  </div>
                </div>
                <div
                  className="h-44 rounded-lg bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 p-gutter-md flex items-end justify-between gap-gutter-md relative"
                  role="img"
                  aria-label="Bar chart comparing monthly income and expense from July to December 2026"
                >
                  {SIX_MONTH_CASHFLOW.map((m) => {
                    const expenseVal = m.month === 'Dec' ? decExpenseSen : m.expenseSen;
                    const incH = Math.max(16, Math.round((m.incomeSen / maxBarSen) * 112));
                    const expH = Math.max(12, Math.round((expenseVal / maxBarSen) * 112));
                    return (
                      <div
                        key={m.month}
                        onMouseEnter={() => setHoveredMonth(m.month)}
                        onMouseLeave={() => setHoveredMonth(null)}
                        className="flex-1 flex flex-col items-center gap-gutter-xs relative cursor-default"
                      >
                        {hoveredMonth === m.month && (
                          <div className="absolute -top-9 z-10 px-2 py-1 rounded bg-light-inverse-surface text-light-inverse-on-surface text-label-sm whitespace-nowrap shadow tabular-nums">
                            +{formatMYR(m.incomeSen)} / -{formatMYR(expenseVal)}
                          </div>
                        )}
                        <div className="w-full flex items-end justify-center gap-gutter-xs h-28">
                          <div
                            style={{ height: `${incH}px` }}
                            className="w-3 rounded-t-sm bg-light-secondary dark:bg-dark-secondary transition-all duration-150"
                          />
                          <div
                            style={{ height: `${expH}px` }}
                            className="w-3 rounded-t-sm bg-light-primary dark:bg-dark-primary transition-all duration-150"
                          />
                        </div>
                        <span
                          className={`text-body-sm ${
                            m.month === 'Dec'
                              ? 'font-label text-light-on-surface dark:text-dark-on-surface'
                              : 'font-body text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {m.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top 5 Categories Breakdown */}
              <div className="md:col-span-5 flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Top 5 Categories
                </span>
                <div className="flex flex-col gap-gutter-sm">
                  {topCategories.length === 0 ? (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      No expenses in selected range.
                    </p>
                  ) : (
                    topCategories.map(([cat, totalSen], idx) => (
                      <div key={cat} className="flex items-center justify-between gap-gutter-sm">
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              categoryDotColors[idx % categoryDotColors.length]
                            }`}
                            aria-hidden="true"
                          />
                          <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface truncate">
                            {cat}
                          </span>
                        </div>
                        <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
                          {formatMYR(totalSen)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Recent Transactions */}
          <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t.section_recent_txns}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Latest activity across banks, e-wallets, and cash
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                See all {activeTxns.length}
              </button>
            </header>

            <div className="flex flex-col gap-gutter-sm">
              {activeTxns.slice(0, 7).map((tx) => {
                const st = getCategoryStyle(tx.category, tx.type);
                const amountText =
                  tx.type === 'income'
                    ? formatMYR(tx.amountSen, true)
                    : tx.type === 'transfer'
                      ? formatMYR(tx.amountSen)
                      : formatMYR(-tx.amountSen, true);
                const amountClass =
                  tx.type === 'income'
                    ? 'text-light-success dark:text-dark-success'
                    : tx.type === 'transfer'
                      ? 'text-light-tertiary dark:text-dark-tertiary'
                      : 'text-light-error dark:text-dark-error';

                return (
                  <div
                    key={tx.id}
                    className="rounded-lg bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/50 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-md min-w-0">
                      <span
                        className={`inline-flex items-center justify-center w-10 h-10 rounded-md shrink-0 ${st.bg} ${st.text}`}
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">
                          {st.icon}
                        </span>
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {tx.payee}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {formatDisplayDate(tx.date)} •{' '}
                          {tx.type === 'transfer'
                            ? `${tx.accountName} → ${tx.toAccountName}`
                            : `${tx.category} • ${tx.accountName}`}
                        </p>
                      </div>
                    </div>
                    <p className={`font-label text-label-lg tabular-nums shrink-0 ${amountClass}`}>
                      {amountText}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right 4 Columns: Budgets + Accounts + Ask Duitku AI */}
        <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
          {/* Budget Status */}
          <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {t.section_budgets}
              </h2>
              <span
                role="status"
                className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${
                  overallPct >= 100
                    ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                    : overallPct >= 75
                      ? 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                      : 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                }`}
              >
                <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                  {overallPct >= 75 ? 'warning' : 'check_circle'}
                </span>
                <span className="font-label text-label-sm tabular-nums">{overallPct}% Used</span>
              </span>
            </header>

            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Overall Monthly Cap
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {formatMYR(decExpenseSen)} / {formatMYR(overallCapSen)}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-highest overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, overallPct)}%` }}
                  className="h-full rounded-full bg-light-warning dark:bg-dark-warning"
                />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
              {budgets
                .filter((b) => !b.isOverall)
                .slice(0, 3)
                .map((b) => {
                  const spentSen = activeTxns
                    .filter(
                      (tx) =>
                        tx.type === 'expense' &&
                        tx.date >= '2026-12-01' &&
                        (tx.category === b.category ||
                          (b.category === 'Food & Groceries' && tx.category === 'Mamak & Kopitiam')),
                    )
                    .reduce((s, tx) => s + tx.amountSen, 0);
                  const pct = Math.min(100, Math.round((spentSen / b.limitSen) * 100));
                  return (
                    <div key={b.id} className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                          {b.name}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {formatMYR(spentSen)} / {formatMYR(b.limitSen)}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-highest overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full ${
                            pct >= 100
                              ? 'bg-light-error dark:bg-dark-error'
                              : pct >= 75
                                ? 'bg-light-warning dark:bg-dark-warning'
                                : 'bg-light-primary dark:bg-dark-primary'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>

          {/* Accounts & Wallets */}
          <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {t.section_accounts}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('accounts')}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Manage
              </button>
            </header>

            <div className="flex flex-col gap-gutter-sm">
              {accounts.slice(0, 5).map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => onNavigate('accounts')}
                  className="rounded-lg bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/60 border border-light-outline-variant/40 dark:border-dark-outline-variant/40 px-gutter-md py-gutter-sm hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-highest transition-colors duration-120 flex items-center justify-between gap-gutter-sm text-left"
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <span
                      className={`inline-flex items-center justify-center w-9 h-9 rounded-md shrink-0 ${getAccountBadgeClasses(
                        acc.colorVariant,
                      )}`}
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        {acc.icon}
                      </span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {acc.name}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {acc.subtitle}
                      </p>
                    </div>
                  </div>
                  <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
                    {formatMYR(acc.balanceSen)}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* Ask Duitku AI Card */}
          <article className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  {t.section_ai}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Gemini-powered insights
                </p>
              </div>
              <span className="material-symbols-outlined text-light-tertiary dark:text-dark-tertiary" aria-hidden="true">
                auto_awesome
              </span>
            </header>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
              Your 12.12 Shopee spend was RM 89.00, within your RM 300.00 Shopping budget. You saved
              RM 300.00 into ASB this month.
            </p>
            <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Not regulated financial advice
              </span>
              <button
                type="button"
                onClick={() => onNavigate('insights')}
                className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
              >
                Ask Duitku
              </button>
            </footer>
          </article>
        </div>
      </div>
    </>
  );
};
