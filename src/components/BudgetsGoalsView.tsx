import React, { useMemo, useState } from 'react';
import { formatMYR } from '../data/i18n';
import { BudgetItem, SavingsGoalItem, TransactionItem } from '../types';

interface BudgetsGoalsViewProps {
  ownerId: string;
  budgets: BudgetItem[];
  goals: SavingsGoalItem[];
  transactions: TransactionItem[];
  rolloverEnabled: boolean;
  isViewer: boolean;
  onToggleRollover: (val: boolean) => Promise<void>;
  onSaveBudget: (budget: BudgetItem) => Promise<void>;
  onSaveGoal: (goal: SavingsGoalItem, isNew: boolean) => Promise<void>;
}

export const BudgetsGoalsView: React.FC<BudgetsGoalsViewProps> = ({
  ownerId,
  budgets,
  goals,
  transactions,
  rolloverEnabled,
  isViewer,
  onToggleRollover,
  onSaveBudget,
  onSaveGoal,
}) => {
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [budgetCat, setBudgetCat] = useState('Food & Groceries');
  const [budgetLimit, setBudgetLimit] = useState('700.00');
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('5000.00');
  const [goalSaved, setGoalSaved] = useState('500.00');
  const [goalMonthly, setGoalMonthly] = useState('400.00');
  const [goalDate, setGoalDate] = useState('Dec 2027');
  const [busy, setBusy] = useState(false);

  const decExpenses = useMemo(
    () => transactions.filter((t) => !t.isTrashed && t.type === 'expense' && t.date >= '2026-12-01'),
    [transactions],
  );

  const getSpentSen = (b: BudgetItem): number => {
    if (b.isOverall) return decExpenses.reduce((s, t) => s + t.amountSen, 0);
    return decExpenses
      .filter(
        (t) =>
          t.category === b.category ||
          (b.category === 'Food & Groceries' && t.category === 'Mamak & Kopitiam'),
      )
      .reduce((s, t) => s + t.amountSen, 0);
  };

  const handleCreateBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const limitSen = Math.max(1000, Math.round((parseFloat(budgetLimit) || 500) * 100));
      await onSaveBudget({
        id: `bdg_${Date.now()}`,
        ownerId,
        name: budgetCat === 'All' ? 'Overall Monthly Cap' : budgetCat,
        category: budgetCat,
        limitSen,
        rollover: rolloverEnabled,
        isOverall: budgetCat === 'All',
        isDemo: false,
      });
      setShowBudgetModal(false);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName.trim()) return;
    setBusy(true);
    try {
      await onSaveGoal(
        {
          id: `goal_${Date.now()}`,
          ownerId,
          name: goalName.trim(),
          targetSen: Math.max(1000, Math.round((parseFloat(goalTarget) || 5000) * 100)),
          savedSen: Math.max(0, Math.round((parseFloat(goalSaved) || 0) * 100)),
          monthlyContributionSen: Math.max(0, Math.round((parseFloat(goalMonthly) || 200) * 100)),
          targetDate: goalDate.trim() || 'Dec 2027',
          linkedAccountName: 'Maybank Savings',
          icon: 'savings',
          colorVariant: 'primary',
          isDemo: false,
        },
        true,
      );
      setGoalName('');
      setShowGoalModal(false);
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
            onClick={() => setShowGoalModal(true)}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
            <span>New Goal</span>
          </button>
          <button
            type="button"
            onClick={() => setShowBudgetModal(true)}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm font-label text-label-lg"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">tune</span>
            <span>Set Budget</span>
          </button>
        </div>
      )}

      {/* Monthly Budgets Section */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              December 2026 Budgets
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Alerts at 70% (info), 90% (warning), and 100% (over-budget)
            </p>
          </div>
          <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
            <input
              type="checkbox"
              disabled={isViewer}
              checked={rolloverEnabled}
              onChange={(e) => onToggleRollover(e.target.checked)}
              className="rounded-sm border-light-outline-variant text-light-primary"
            />
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Rollover unused budget
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
          {budgets.map((b) => {
            const spentSen = getSpentSen(b);
            const pct = Math.round((spentSen / b.limitSen) * 100);
            const isOver = pct >= 100;
            const isWarn = pct >= 70 && pct < 100;
            const diffSen = b.limitSen - spentSen;
            return (
              <article
                key={b.id}
                className={`h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border p-gutter-lg flex flex-col justify-between gap-gutter-sm ${
                  isOver
                    ? 'border-light-error/40 dark:border-dark-error/40'
                    : 'border-light-outline-variant/50 dark:border-dark-outline-variant/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {b.name}
                  </h3>
                  <span
                    className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm tabular-nums ${
                      isOver
                        ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                        : isWarn
                          ? 'bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container'
                          : 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                    }`}
                  >
                    {pct}% {isOver ? 'Over' : isWarn ? 'Warning' : 'On track'}
                  </span>
                </div>
                <p
                  className={`font-headline text-headline-md tabular-nums ${
                    isOver
                      ? 'text-light-error dark:text-dark-error'
                      : 'text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {formatMYR(spentSen)} / {formatMYR(b.limitSen)}
                </p>
                <div className="w-full h-3 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-highest overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, pct)}%` }}
                    className={`h-full rounded-full ${
                      isOver
                        ? 'bg-light-error dark:bg-dark-error'
                        : isWarn
                          ? 'bg-light-warning dark:bg-dark-warning'
                          : 'bg-light-primary dark:bg-dark-primary'
                    }`}
                  />
                </div>
                <p
                  className={`font-body text-body-sm tabular-nums ${
                    isOver
                      ? 'text-light-error dark:text-dark-error'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {diffSen < 0
                    ? `Exceeded by ${formatMYR(Math.abs(diffSen))}`
                    : `${formatMYR(diffSen)} remaining for 18 days`}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Savings Goals Section */}
      <section className="flex flex-col gap-gutter-md">
        <div>
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Savings Goals
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Islamic-finance friendly projections (0% interest assumption by default)
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {goals.map((goal) => {
            const pct = Math.min(100, (goal.savedSen / goal.targetSen) * 100);
            const iconBoxClass =
              goal.colorVariant === 'secondary'
                ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
                : goal.colorVariant === 'tertiary'
                  ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                  : 'bg-light-primary-container text-light-on-primary-container';
            const barClass =
              goal.colorVariant === 'secondary'
                ? 'bg-light-secondary dark:bg-dark-secondary'
                : goal.colorVariant === 'tertiary'
                  ? 'bg-light-tertiary dark:bg-dark-tertiary'
                  : 'bg-light-primary dark:bg-dark-primary';

            return (
              <article
                key={goal.id}
                className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center justify-center w-10 h-10 rounded-md ${iconBoxClass}`}>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {goal.icon}
                    </span>
                  </span>
                  <span className="font-label text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                    {pct.toFixed(1)}%
                  </span>
                </div>
                <div>
                  <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {goal.name}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Target: {goal.targetDate} • {goal.linkedAccountName}
                  </p>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {formatMYR(goal.savedSen)} / {formatMYR(goal.targetSen)}
                  </p>
                  <div className="w-full h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-highest overflow-hidden">
                    <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${barClass}`} />
                  </div>
                  <div className="flex items-center justify-between gap-gutter-xs">
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {formatMYR(goal.monthlyContributionSen)}/mo (0% assumption)
                    </p>
                    {!isViewer && (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveGoal(
                            {
                              ...goal,
                              savedSen: Math.min(goal.targetSen, goal.savedSen + 10000),
                            },
                            false,
                          )
                        }
                        className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                      >
                        + RM 100
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Set Budget Modal */}
      {showBudgetModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-gutter-md">
          <form
            onSubmit={handleCreateBudget}
            className="max-w-md w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/50 p-gutter-lg shadow-xl flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg">Set Monthly Budget</h3>
              <button type="button" onClick={() => setShowBudgetModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Category</span>
              <select
                value={budgetCat}
                onChange={(e) => setBudgetCat(e.target.value)}
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md"
              >
                <option value="All">Overall Monthly Cap</option>
                <option value="Food & Groceries">Food &amp; Groceries</option>
                <option value="Transport">Transport</option>
                <option value="Shopping">Shopping</option>
                <option value="Utilities (TNB & Unifi)">Utilities (TNB &amp; Unifi)</option>
                <option value="Healthcare">Healthcare</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Monthly Limit (RM)</span>
              <input
                type="number"
                step="50"
                min="50"
                value={budgetLimit}
                onChange={(e) => setBudgetLimit(e.target.value)}
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md tabular-nums"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              {busy ? 'Saving...' : 'Save Budget'}
            </button>
          </form>
        </div>
      )}

      {/* New Goal Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-gutter-md">
          <form
            onSubmit={handleCreateGoal}
            className="max-w-md w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/50 p-gutter-lg shadow-xl flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg">New Savings Goal</h3>
              <button type="button" onClick={() => setShowGoalModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Goal Name</span>
              <input
                type="text"
                required
                placeholder="e.g. Hari Raya Travel, Home Deposit"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md"
              />
            </label>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Target (RM)</span>
                <input
                  type="number"
                  step="100"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Saved so far (RM)</span>
                <input
                  type="number"
                  step="50"
                  value={goalSaved}
                  onChange={(e) => setGoalSaved(e.target.value)}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md tabular-nums"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Monthly Plan (RM)</span>
                <input
                  type="number"
                  step="50"
                  value={goalMonthly}
                  onChange={(e) => setGoalMonthly(e.target.value)}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Target Date</span>
                <input
                  type="text"
                  value={goalDate}
                  onChange={(e) => setGoalDate(e.target.value)}
                  className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant px-gutter-md py-gutter-sm text-body-md"
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              {busy ? 'Creating...' : 'Create Goal'}
            </button>
          </form>
        </div>
      )}
    </>
  );
};
