import React, { useState } from 'react';
import { AccountItem, Language } from '../types';

interface OnboardingViewProps {
  ownerId: string;
  initialLanguage: Language;
  onComplete: (params: {
    language: Language;
    monthStartDay: number;
    firstAccount: AccountItem;
    monthlyCapSen: number;
  }) => Promise<void>;
  onSkipDemo: () => Promise<void>;
}

const PROVIDERS = [
  { id: 'maybank', label: 'Maybank / MAE', defaultName: 'Maybank Savings', provider: 'Maybank', type: 'bank' as const, icon: 'account_balance', color: 'primary' as const },
  { id: 'cimb', label: 'CIMB Bank', defaultName: 'CIMB Current', provider: 'CIMB', type: 'bank' as const, icon: 'account_balance', color: 'error' as const },
  { id: 'tng', label: "Touch 'n Go", defaultName: "Touch 'n Go eWallet", provider: 'TNG', type: 'ewallet' as const, icon: 'qr_code_2', color: 'tertiary' as const },
  { id: 'shopee', label: 'ShopeePay / Grab', defaultName: 'ShopeePay', provider: 'ShopeePay', type: 'ewallet' as const, icon: 'wallet', color: 'warning' as const },
];

const STARTER_CATEGORIES = [
  'Mamak & Kopitiam',
  'Food & Groceries',
  'Grab / Transit',
  'Toll & Parking',
  'Utilities (TNB & Unifi)',
  'Zakat & Sedekah',
  'Healthcare',
  'Lifestyle & Books',
];

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  ownerId,
  initialLanguage,
  onComplete,
  onSkipDemo,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(2);
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [monthStartDay, setMonthStartDay] = useState<number>(1);
  const [selectedProvider, setSelectedProvider] = useState('maybank');
  const [accountName, setAccountName] = useState('Maybank Savings');
  const [openingBalance, setOpeningBalance] = useState('5,200.00');
  const [selectedCats, setSelectedCats] = useState<string[]>([
    'Mamak & Kopitiam',
    'Food & Groceries',
    'Grab / Transit',
    'Utilities (TNB & Unifi)',
    'Zakat & Sedekah',
  ]);
  const [monthlyCap, setMonthlyCap] = useState('2800.00');
  const [busy, setBusy] = useState(false);

  const handleSelectProvider = (p: (typeof PROVIDERS)[number]) => {
    setSelectedProvider(p.id);
    setAccountName(p.defaultName);
  };

  const toggleCat = (cat: string) => {
    setSelectedCats((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  };

  const handleFinish = async () => {
    setBusy(true);
    try {
      const providerMeta = PROVIDERS.find((p) => p.id === selectedProvider) ?? PROVIDERS[0];
      const parsedBal = parseFloat(openingBalance.replace(/,/g, '')) || 0;
      const parsedCap = parseFloat(monthlyCap.replace(/,/g, '')) || 2800;
      const firstAccount: AccountItem = {
        id: `acc_${Date.now()}`,
        ownerId,
        name: accountName.trim() || providerMeta.defaultName,
        provider: providerMeta.provider,
        subtitle: `${providerMeta.type === 'ewallet' ? 'eWallet' : 'Bank'} • ${providerMeta.provider}`,
        type: providerMeta.type,
        balanceSen: Math.round(parsedBal * 100),
        creditLimitSen: 0,
        includeInNetWorth: true,
        icon: providerMeta.icon,
        colorVariant: providerMeta.color,
        isDemo: false,
      };
      await onComplete({
        language,
        monthStartDay,
        firstAccount,
        monthlyCapSen: Math.round(parsedCap * 100),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-gutter-md md:p-gutter-xl max-w-4xl mx-auto">
      {/* Top Stepper Header */}
      <header className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
            <span
              className="material-symbols-outlined text-title-md"
              style={{ fontVariationSettings: "'FILL' 1" }}
              aria-hidden="true"
            >
              account_balance_wallet
            </span>
          </span>
          <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Duitku Setup
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary">
            <span className="font-label text-label-sm tabular-nums">Step {step} of 4</span>
          </span>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onSkipDemo();
            } finally {
              setBusy(false);
            }
          }}
          className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline disabled:opacity-50"
        >
          Skip &amp; load demo data
        </button>
      </header>

      {/* Wizard Glass Card */}
      <main className="my-auto py-gutter-lg">
        <section className="rounded-xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-2xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg md:p-gutter-xl shadow-xl flex flex-col gap-gutter-xl">
          {step === 1 && (
            <>
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  Choose language &amp; salary cycle
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Duitku formats all Ringgit amounts in MYR and lets you align your monthly budget with payday.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Language
                  </span>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                    className="rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                  >
                    <option value="en">English (en-MY)</option>
                    <option value="ms">Bahasa Malaysia (ms-MY)</option>
                  </select>
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Month Start Day (1–28)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={monthStartDay}
                    onChange={(e) => setMonthStartDay(Math.min(28, Math.max(1, Number(e.target.value) || 1)))}
                    className="rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md tabular-nums"
                  />
                </label>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  Add your first Malaysian account
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Start with your main salary bank or daily e-wallet. You can add more or load 6 months of demo data anytime.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                  <span className="material-symbols-outlined text-label-md" aria-hidden="true">check_circle</span>
                  <span className="font-label text-label-sm">
                    Language: {language === 'en' ? 'English (EN)' : 'Bahasa Malaysia (BM)'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container">
                  <span className="material-symbols-outlined text-label-md" aria-hidden="true">check_circle</span>
                  <span className="font-label text-label-sm">
                    Currency: MYR • Month start: Day {monthStartDay}
                  </span>
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Choose provider
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                  {PROVIDERS.map((p) => {
                    const active = selectedProvider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectProvider(p)}
                        className={`rounded-lg p-gutter-md text-left flex flex-col gap-gutter-xs transition-colors duration-120 ${
                          active
                            ? 'bg-light-primary-container text-light-on-primary-container shadow-sm'
                            : 'bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        <span className="material-symbols-outlined" aria-hidden="true">{p.icon}</span>
                        <span className="font-label text-label-md">{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Account name
                  </span>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className="w-full rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                    Opening balance (RM)
                  </span>
                  <input
                    type="text"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    className="w-full rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
                  />
                </label>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  Pick your Malaysian categories
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Select the categories you track most often for faster Quick Add entry.
                </p>
              </div>
              <div className="flex flex-wrap gap-gutter-sm">
                {STARTER_CATEGORIES.map((cat) => {
                  const active = selectedCats.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCat(cat)}
                      className={`px-gutter-md py-gutter-sm rounded-full font-label text-label-md transition-colors duration-120 ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant/50 text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                  Set your monthly budget cap
                </h1>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Duitku alerts you gently at 70%, 90%, and 100% of your monthly cap.
                </p>
              </div>
              <label className="flex flex-col gap-gutter-xs max-w-sm">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Monthly Budget Cap (RM)
                </span>
                <input
                  type="number"
                  step="50"
                  value={monthlyCap}
                  onChange={(e) => setMonthlyCap(e.target.value)}
                  className="rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-headline-md tabular-nums"
                />
              </label>
            </>
          )}

          <footer className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
              className="px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-lg disabled:opacity-40"
            >
              Back
            </button>
            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => ((s + 1) as 1 | 2 | 3 | 4))}
                className="inline-flex items-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm font-label text-label-lg"
              >
                <span>{step === 2 ? 'Save & Pick Categories' : 'Continue'}</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">arrow_forward</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleFinish}
                className="inline-flex items-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm font-label text-label-lg disabled:opacity-50"
              >
                <span>{busy ? 'Setting up...' : 'Launch Duitku'}</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">check</span>
              </button>
            )}
          </footer>
        </section>
      </main>

      <footer className="text-center">
        <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          No bank passwords or PINs are ever requested or stored.
        </span>
      </footer>
    </div>
  );
};
