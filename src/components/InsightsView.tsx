import React, { useMemo, useState } from 'react';
import { formatMYR } from '../data/i18n';
import { AccountItem, BudgetItem, Language, SavingsGoalItem, TransactionItem } from '../types';

interface InsightsViewProps {
  language: Language;
  accounts: AccountItem[];
  transactions: TransactionItem[];
  budgets: BudgetItem[];
  goals: SavingsGoalItem[];
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
}

const PRESET_PROMPTS_EN = [
  'How can I maximise my LHDN YA 2026 tax relief before 31 December?',
  'Check my December budget pace across categories.',
  'Analyse my Mamak, Kopitiam & food spending this month.',
  'How is my savings rate and emergency fund progress?',
];

const PRESET_PROMPTS_MS = [
  'Bagaimana saya boleh maksimumkan pelepasan cukai LHDN YA 2026 sebelum 31 Disember?',
  'Semak prestasi bajet bulan Disember saya.',
  'Analisis perbelanjaan Mamak, Kopitiam & makanan bulan ini.',
  'Bagaimana kadar simpanan dan sasaran dana kecemasan saya?',
];

export const InsightsView: React.FC<InsightsViewProps> = ({
  language,
  accounts,
  transactions,
  budgets,
  goals,
}) => {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init_ai',
      sender: 'ai',
      text:
        language === 'ms'
          ? 'Hai! Saya Duitku AI. Tanya saya tentang aliran tunai Disember anda, had bajet kategori, atau peluang pelepasan cukai LHDN YA 2026.'
          : 'Hi! I am Duitku AI. Ask me about your December cashflow, category budget pace, or LHDN YA 2026 tax relief opportunities.',
      timestamp: 'Now',
    },
  ]);

  const summary = useMemo(() => {
    const active = transactions.filter((t) => !t.isTrashed);
    const dec = active.filter((t) => t.date >= '2026-12-01');
    const netWorthSen = accounts.filter((a) => a.includeInNetWorth).reduce((s, a) => s + a.balanceSen, 0);
    const decIncomeSen = dec.filter((t) => t.type === 'income').reduce((s, t) => s + t.amountSen, 0);
    const decExpenseSen = dec.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amountSen, 0);

    const categoryBreakdown: Record<string, string> = {};
    dec
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const prev = Number(categoryBreakdown[t.category]?.replace(/[^0-9.]/g, '') || 0);
        categoryBreakdown[t.category] = `RM ${(prev + t.amountSen / 100).toFixed(2)}`;
      });

    const lhdnTotals = {
      lifestyleRM: (
        active.filter((t) => t.lhdnCategory === 'lifestyle').reduce((s, t) => s + t.amountSen, 0) / 100
      ).toFixed(2),
      epfInsuranceRM: (
        active.filter((t) => t.lhdnCategory === 'epf_insurance').reduce((s, t) => s + t.amountSen, 0) / 100
      ).toFixed(2),
      medicalRM: (
        active.filter((t) => t.lhdnCategory === 'medical').reduce((s, t) => s + t.amountSen, 0) / 100
      ).toFixed(2),
      zakatRM: (
        active.filter((t) => t.lhdnCategory === 'zakat').reduce((s, t) => s + t.amountSen, 0) / 100
      ).toFixed(2),
    };

    return {
      netWorth: formatMYR(netWorthSen),
      decemberIncome: formatMYR(decIncomeSen),
      decemberExpense: formatMYR(decExpenseSen),
      decemberCategories: categoryBreakdown,
      budgets: budgets.map((b) => ({ name: b.name, limit: formatMYR(b.limitSen) })),
      goals: goals.map((g) => ({
        name: g.name,
        saved: formatMYR(g.savedSen),
        target: formatMYR(g.targetSen),
      })),
      lhdnYA2026: lhdnTotals,
    };
  }, [accounts, transactions, budgets, goals]);

  const netWorthSen = useMemo(
    () => accounts.filter((a) => a.includeInNetWorth).reduce((s, a) => s + a.balanceSen, 0),
    [accounts],
  );
  const decIncomeSen = useMemo(
    () =>
      transactions
        .filter((t) => !t.isTrashed && t.type === 'income' && t.date >= '2026-12-01')
        .reduce((s, t) => s + t.amountSen, 0),
    [transactions],
  );
  const decExpenseSen = useMemo(
    () =>
      transactions
        .filter((t) => !t.isTrashed && t.type === 'expense' && t.date >= '2026-12-01')
        .reduce((s, t) => s + t.amountSen, 0),
    [transactions],
  );

  const askDuitku = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    setErrorMsg(null);
    const nowLabel = new Date().toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, sender: 'user', text: trimmed, timestamp: nowLabel },
    ]);
    setQuestion('');
    setLoading(true);

    try {
      const resp = await fetch('/api/gemini/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          summary,
          language,
        }),
      });
      const data = (await resp.json()) as { answer?: string; error?: string };
      if (!resp.ok || !data.answer) {
        throw new Error(data.error || 'Could not generate AI insight.');
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `ai_${Date.now()}`,
          sender: 'ai',
          text: data.answer || '',
          timestamp: new Date().toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Duitku AI.');
    } finally {
      setLoading(false);
    }
  };

  const presets = language === 'ms' ? PRESET_PROMPTS_MS : PRESET_PROMPTS_EN;

  return (
    <div className="flex flex-col gap-gutter-lg max-w-5xl w-full mx-auto">
      {/* Context KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
        <div className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-md">
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
            Net Worth Context
          </span>
          <p className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatMYR(netWorthSen)}
          </p>
        </div>
        <div className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-md">
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
            December Income
          </span>
          <p className="font-headline text-title-lg text-light-success dark:text-dark-success tabular-nums">
            {formatMYR(decIncomeSen, true)}
          </p>
        </div>
        <div className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-md">
          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
            December Expense
          </span>
          <p className="font-headline text-title-lg text-light-error dark:text-dark-error tabular-nums">
            {formatMYR(-decExpenseSen, true)}
          </p>
        </div>
      </section>

      {/* Main Conversational Workspace */}
      <section className="rounded-xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40">
          <div className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-tertiary-container text-light-on-tertiary-container">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                auto_awesome
              </span>
            </span>
            <div>
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Ask Duitku AI
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Anonymized totals sent securely via server proxy • No raw PII shared
              </p>
            </div>
          </div>
          <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Not regulated financial advice
          </span>
        </header>

        {/* Preset Malaysian Questions */}
        <div className="flex flex-wrap gap-gutter-xs">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              disabled={loading}
              onClick={() => void askDuitku(p)}
              className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/50 dark:border-dark-outline-variant/50 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-primary-container hover:text-light-on-primary-container transition-colors duration-120 text-left disabled:opacity-50"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Message Thread */}
        <div className="flex flex-col gap-gutter-md max-h-[420px] overflow-y-auto pr-gutter-xs py-gutter-xs">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col gap-gutter-xs max-w-[85%] ${
                msg.sender === 'user' ? 'self-end items-end' : 'self-start items-start'
              }`}
            >
              <div
                className={`rounded-xl px-gutter-md py-gutter-sm ${
                  msg.sender === 'user'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-low/90 dark:bg-dark-surface-container-high/90 border border-light-outline-variant/40 dark:border-dark-outline-variant/40 text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                <p className="font-body text-body-md whitespace-pre-line">{msg.text}</p>
              </div>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant px-gutter-xs">
                {msg.sender === 'ai' ? 'Duitku AI' : 'You'} • {msg.timestamp}
              </span>
            </div>
          ))}
          {loading && (
            <div className="self-start rounded-xl bg-light-surface-container-low/90 dark:bg-dark-surface-container-high/90 border border-light-outline-variant/40 px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined animate-spin text-light-primary dark:text-dark-primary">
                progress_activity
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Analysing your MYR figures...
              </span>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container p-gutter-sm font-body text-body-sm">
            {errorMsg}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askDuitku(question);
          }}
          className="flex flex-col sm:flex-row gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              language === 'ms'
                ? 'Tanya tentang bajet, pelepasan LHDN atau simpanan anda...'
                : 'Ask about your December budget, LHDN tax relief, or savings...'
            }
            aria-label="Ask Duitku AI"
            className="flex-1 rounded-full bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high/90 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              send
            </span>
            <span>Ask</span>
          </button>
        </form>
      </section>
    </div>
  );
};
