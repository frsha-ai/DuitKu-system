import React, { useState } from 'react';
import { TRANSLATIONS } from '../data/i18n';
import { AppView, Language, UserProfile } from '../types';

interface ShellLayoutProps {
  profile: UserProfile;
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  language: Language;
  onToggleLanguage: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenQuickAdd: (initialScanMode?: boolean) => void;
  onSignOut: () => void;
  isViewer: boolean;
  maintenanceBanner?: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ view: AppView; icon: string; labelKey: string }> = [
  { view: 'dashboard', icon: 'dashboard', labelKey: 'nav_dashboard' },
  { view: 'transactions', icon: 'receipt_long', labelKey: 'nav_transactions' },
  { view: 'accounts', icon: 'account_balance', labelKey: 'nav_accounts' },
  { view: 'budgets', icon: 'pie_chart', labelKey: 'nav_budgets' },
  { view: 'goals', icon: 'savings', labelKey: 'nav_goals' },
  { view: 'reports', icon: 'bar_chart', labelKey: 'nav_reports' },
  { view: 'insights', icon: 'auto_awesome', labelKey: 'nav_insights' },
  { view: 'settings', icon: 'settings', labelKey: 'nav_settings' },
];

export const ShellLayout: React.FC<ShellLayoutProps> = ({
  profile,
  currentView,
  onNavigate,
  language,
  onToggleLanguage,
  isDark,
  onToggleTheme,
  onOpenQuickAdd,
  onSignOut,
  isViewer,
  maintenanceBanner,
  children,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const t = TRANSLATIONS[language];
  const isAdminUser = profile.role === 'admin' || profile.role === 'super_admin';

  const pageTitleMap: Record<AppView, string> = {
    login: 'Duitku',
    onboarding: 'Duitku Setup',
    dashboard: t.page_dashboard,
    transactions: t.page_transactions,
    accounts: t.page_accounts,
    budgets: t.page_budgets,
    goals: t.page_goals,
    reports: t.page_reports,
    insights: t.page_insights,
    settings: t.page_settings,
    admin: t.page_admin,
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row pb-24 lg:pb-0">
      {/* Persistent Glassmorphic Sidebar (Desktop) */}
      <aside className="hidden lg:flex w-64 shrink-0 min-h-screen sticky top-0 h-screen bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border-r border-light-outline-variant/40 dark:border-dark-outline-variant/40 p-gutter-lg flex-col justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xl">
          {/* Brand Mark */}
          <div className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm">
              <span
                className="material-symbols-outlined text-title-lg"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                account_balance_wallet
              </span>
            </span>
            <div>
              <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface block">
                Duitku
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                MYR • Kuala Lumpur
              </span>
            </div>
          </div>

          {/* Role-aware Primary Navigation */}
          <nav aria-label="Primary" className="flex flex-col gap-gutter-xs">
            {NAV_ITEMS.map((item) => {
              const active = currentView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors duration-120 text-left ${
                    active
                      ? 'bg-light-primary-container text-light-on-primary-container shadow-sm'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low/80 dark:hover:bg-dark-surface-container-high/80'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-title-md"
                    style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{t[item.labelKey]}</span>
                </button>
              );
            })}

            {isAdminUser && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                aria-current={currentView === 'admin' ? 'page' : undefined}
                className={`flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors duration-120 text-left mt-gutter-xs border-t border-light-outline-variant/30 pt-gutter-sm ${
                  currentView === 'admin'
                    ? 'bg-light-primary-container text-light-on-primary-container shadow-sm'
                    : 'text-light-tertiary dark:text-dark-tertiary hover:bg-light-surface-container-low/80 dark:hover:bg-dark-surface-container-high/80'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  admin_panel_settings
                </span>
                <span>{t.nav_admin}</span>
              </button>
            )}
          </nav>
        </div>

        {/* User Profile & PDPA Status */}
        <div className="flex flex-col gap-gutter-sm">
          <div className="rounded-lg bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/70 border border-light-outline-variant/40 dark:border-dark-outline-variant/40 p-gutter-md flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-md shrink-0">
                {profile.initials}
              </span>
              <div className="min-w-0">
                <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {profile.displayName}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  {profile.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-highest"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">logout</span>
            </button>
          </div>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant px-gutter-xs">
            PDPA 2010 • asia-southeast1
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {maintenanceBanner && (
          <div className="bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container px-gutter-xl py-gutter-xs text-center font-label text-label-sm">
            Scheduled maintenance notice: Read & write operations remain active in asia-southeast1.
          </div>
        )}

        {/* Mobile Sticky Glass Header */}
        <header className="lg:hidden sticky top-0 z-20 bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm">
              <span
                className="material-symbols-outlined text-title-md"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                account_balance_wallet
              </span>
            </span>
            <div>
              <h1 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {currentView === 'dashboard' ? 'Duitku' : pageTitleMap[currentView]}
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {profile.displayName} • {profile.isDemo ? 'Demo' : 'Synced'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="px-gutter-sm py-1.5 rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
            >
              {language === 'en' ? 'EN' : 'BM'}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle dark and light mode"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {isDark ? 'light_mode' : 'dark_mode'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="3 unread notifications"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                notifications
              </span>
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-4 h-4 px-gutter-xs rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error">
                <span className="font-label text-label-sm tabular-nums">3</span>
              </span>
            </button>
          </div>
        </header>

        {/* Desktop Top Glass Header */}
        <header className="hidden lg:flex sticky top-0 z-20 bg-light-surface-container-lowest/70 dark:bg-dark-surface-container/70 backdrop-blur-xl border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 px-gutter-xl py-gutter-md items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {pageTitleMap[currentView]}
            </h1>
            <span
              role="status"
              className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${
                isViewer
                  ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                  : 'bg-light-secondary-container/80 dark:bg-dark-secondary-container/80 text-light-on-secondary-container dark:text-dark-on-secondary-container'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isViewer
                    ? 'bg-light-on-tertiary-container'
                    : 'bg-light-secondary dark:bg-dark-secondary'
                }`}
                aria-hidden="true"
              />
              <span className="font-label text-label-sm whitespace-nowrap">
                {isViewer
                  ? 'Viewer Mode • Read-Only'
                  : profile.isDemo
                    ? 'Demo Data • Dec 2026'
                    : 'Online • Synced'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-gutter-sm relative">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest transition-colors duration-120 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">translate</span>
              <span className="font-label text-label-md">
                {language === 'en' ? 'EN / BM' : 'BM / EN'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle dark and light mode"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant/50 dark:border-dark-outline-variant/50 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest transition-colors duration-120"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {isDark ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="3 unread notifications"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant/50 dark:border-dark-outline-variant/50 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest transition-colors duration-120"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                notifications
              </span>
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-5 h-5 px-gutter-xs rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error"
              >
                <span className="font-label text-label-sm tabular-nums">3</span>
              </span>
            </button>

            {!isViewer && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenQuickAdd(true)}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 backdrop-blur-xl text-light-primary dark:text-dark-primary border border-light-outline-variant/50 dark:border-dark-outline-variant/50 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest transition-colors duration-120 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    document_scanner
                  </span>
                  <span className="font-label text-label-lg">{t.btn_scan}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenQuickAdd(false)}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-120 whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">add</span>
                  <span className="font-label text-label-lg">{t.btn_quick_add}</span>
                </button>
              </>
            )}

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-xl p-gutter-md flex flex-col gap-gutter-sm z-40">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md">Notifications</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary"
                  >
                    Close
                  </button>
                </div>
                <div className="rounded-lg bg-light-warning-container/60 dark:bg-dark-warning-container/60 p-gutter-sm">
                  <p className="font-label text-label-sm text-light-on-warning-container dark:text-dark-on-warning-container">
                    Utilities (TNB &amp; Unifi) exceeded RM 300.00 cap
                  </p>
                </div>
                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high p-gutter-sm">
                  <p className="font-label text-label-sm">
                    Overall Monthly Cap at 83% (RM 2,334.50 / RM 2,800.00)
                  </p>
                </div>
                <div className="rounded-lg bg-light-secondary-container/50 dark:bg-dark-secondary-container/40 p-gutter-sm">
                  <p className="font-label text-label-sm">
                    LHDN YA 2026: RM 6,840.00 relief receipts tagged
                  </p>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-gutter-md lg:p-gutter-xl flex flex-col gap-gutter-lg">
          {children}
        </main>
      </div>

      {/* Floating Glass Bottom Navigation Dock (Mobile) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-3 left-3 right-3 z-30 rounded-full bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high/85 backdrop-blur-2xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-xl px-gutter-md py-gutter-xs flex items-center justify-around"
      >
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className={`flex flex-col items-center gap-gutter-xs py-gutter-xs ${
            currentView === 'dashboard'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span
            className="material-symbols-outlined text-title-lg"
            style={currentView === 'dashboard' ? { fontVariationSettings: "'FILL' 1" } : undefined}
            aria-hidden="true"
          >
            dashboard
          </span>
          <span className="font-label text-label-sm">Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('transactions')}
          className={`flex flex-col items-center gap-gutter-xs py-gutter-xs ${
            currentView === 'transactions'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            receipt_long
          </span>
          <span className="font-label text-label-sm">Txns</span>
        </button>

        <button
          type="button"
          disabled={isViewer}
          onClick={() => onOpenQuickAdd(false)}
          aria-label="Quick Add Transaction"
          className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-md -mt-4 disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-headline-md" aria-hidden="true">add</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('budgets')}
          className={`flex flex-col items-center gap-gutter-xs py-gutter-xs ${
            currentView === 'budgets'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">pie_chart</span>
          <span className="font-label text-label-sm">Budgets</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMoreOpen((v) => !v)}
          className="flex flex-col items-center gap-gutter-xs text-light-on-surface-variant dark:text-dark-on-surface-variant py-gutter-xs"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">menu</span>
          <span className="font-label text-label-sm">More</span>
        </button>
      </nav>

      {/* Mobile More Sheet */}
      {mobileMoreOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm flex items-end">
          <div className="w-full rounded-t-xl bg-light-surface-container-lowest dark:bg-dark-surface-container p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant/40">
              <span className="font-headline text-title-lg">More Screens</span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-gutter-sm">
              {[
                { view: 'accounts' as AppView, icon: 'account_balance', label: t.nav_accounts },
                { view: 'goals' as AppView, icon: 'savings', label: t.nav_goals },
                { view: 'reports' as AppView, icon: 'bar_chart', label: t.nav_reports },
                { view: 'insights' as AppView, icon: 'auto_awesome', label: t.nav_insights },
                { view: 'settings' as AppView, icon: 'settings', label: t.nav_settings },
                ...(isAdminUser
                  ? [{ view: 'admin' as AppView, icon: 'admin_panel_settings', label: t.nav_admin }]
                  : []),
              ].map((m) => (
                <button
                  key={m.view}
                  type="button"
                  onClick={() => {
                    onNavigate(m.view);
                    setMobileMoreOpen(false);
                  }}
                  className="flex items-center gap-gutter-sm p-gutter-md rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-high text-left"
                >
                  <span className="material-symbols-outlined text-light-primary dark:text-dark-primary">
                    {m.icon}
                  </span>
                  <span className="font-label text-label-md">{m.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMoreOpen(false);
                onSignOut();
              }}
              className="mt-gutter-sm w-full py-gutter-sm rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md"
            >
              Sign Out ({profile.displayName})
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
