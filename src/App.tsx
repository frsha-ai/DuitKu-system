import { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  createDemoAccounts,
  createDemoBudgets,
  createDemoGoals,
  createDemoShares,
  createDemoTransactions,
  INITIAL_AUDIT_LOGS,
  INITIAL_DIRECTORY_USERS,
  INITIAL_SYSTEM_SETTINGS,
} from './data/seedData';
import {
  adminUpdateUserRoleOrStatus,
  createOrEnsureUserProfile,
  deleteTransactionPermanently,
  eraseUserAccountInFirestore,
  loadAdminDirectoryAndLogs,
  loadUserFinancialData,
  resetUserDemoDataInFirestore,
  saveAccount,
  saveBudget,
  saveGoal,
  saveShare,
  saveTransaction,
  seedDemoDataToFirestore,
  updateUserProfile,
  writeAuditLog,
} from './services/firestoreService';
import {
  AccountItem,
  AppView,
  AuditLogItem,
  BudgetItem,
  DirectoryUserItem,
  Language,
  SavingsGoalItem,
  SystemSettingsItem,
  TransactionItem,
  UserProfile,
  UserRole,
  UserStatus,
  ViewerShareItem,
} from './types';
import { LoginView } from './components/LoginView';
import { OnboardingView } from './components/OnboardingView';
import { ShellLayout } from './components/ShellLayout';
import { DashboardView } from './components/DashboardView';
import { TransactionsView } from './components/TransactionsView';
import { AccountsView } from './components/AccountsView';
import { BudgetsGoalsView } from './components/BudgetsGoalsView';
import { ReportsView } from './components/ReportsView';
import { InsightsView } from './components/InsightsView';
import { SettingsView } from './components/SettingsView';
import { AdminConsoleView } from './components/AdminConsoleView';
import { QuickAddModal } from './components/QuickAddModal';

async function hashPin(pin: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(`duitku_pin:${pin}`);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `fallback_${pin}`;
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('duitku_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currentView, setCurrentView] = useState<AppView>('dashboard');
  const [isFirebaseSession, setIsFirebaseSession] = useState(false);

  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [budgets, setBudgets] = useState<BudgetItem[]>([]);
  const [goals, setGoals] = useState<SavingsGoalItem[]>([]);
  const [shares, setShares] = useState<ViewerShareItem[]>([]);

  const [directoryUsers, setDirectoryUsers] = useState<DirectoryUserItem[]>(INITIAL_DIRECTORY_USERS);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);
  const [systemSettings, setSystemSettings] = useState<SystemSettingsItem>(INITIAL_SYSTEM_SETTINGS);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddScan, setQuickAddScan] = useState(false);

  const [pinLocked, setPinLocked] = useState(false);
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    document.body.className = `bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background font-body antialiased ${
      isDark ? 'glass-mesh-dark' : 'glass-mesh-light'
    }`;
    try {
      localStorage.setItem('duitku_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  const checkLocalPinLock = (userProfile: UserProfile) => {
    try {
      const savedHash = localStorage.getItem(`duitku_pin_hash_${userProfile.uid}`);
      if (userProfile.pinLockEnabled && savedHash) {
        setPinLocked(true);
      } else {
        setPinLocked(false);
      }
    } catch {
      setPinLocked(false);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAuthReady(true);
        return;
      }
      try {
        const userProfile = await createOrEnsureUserProfile({
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Duitku User',
          email: fbUser.email || 'user@duitku.test',
          pdpaConsent: true,
        });

        if (userProfile.status === 'suspended') {
          setAuthError('This account has been suspended by an administrator.');
          await signOut(auth);
          setProfile(null);
          setIsFirebaseSession(false);
          setAuthReady(true);
          return;
        }

        const finData = await loadUserFinancialData(userProfile.uid);
        setProfile(userProfile);
        setIsFirebaseSession(true);
        setAccounts(finData.accounts);
        setTransactions(finData.transactions);
        setBudgets(finData.budgets);
        setGoals(finData.goals);
        setShares(finData.shares);
        checkLocalPinLock(userProfile);

        if (userProfile.role === 'admin' || userProfile.role === 'super_admin') {
          try {
            const adminData = await loadAdminDirectoryAndLogs();
            if (adminData.users.length > 0) setDirectoryUsers(adminData.users);
            if (adminData.logs.length > 0) setAuditLogs(adminData.logs);
            if (adminData.settings) setSystemSettings(adminData.settings);
          } catch {
            // fallback to initial metadata
          }
        }

        if (!userProfile.onboardingCompleted) {
          setCurrentView('onboarding');
        } else {
          setCurrentView('dashboard');
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to load Firebase profile.');
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  const handleGoogleSignIn = async (_pdpaConsent: boolean) => {
    setAuthError(null);
    setAuthNotice(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in was cancelled.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleEmailAuth = async (params: {
    email: string;
    password: string;
    mode: 'signin' | 'signup';
    pdpaConsent: boolean;
  }) => {
    setAuthError(null);
    setAuthNotice(null);
    setIsSigningIn(true);
    try {
      if (params.mode === 'signup') {
        await createUserWithEmailAndPassword(auth, params.email, params.password);
      } else {
        await signInWithEmailAndPassword(auth, params.email, params.password);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed.';
      if (message.includes('operation-not-allowed')) {
        setAuthError('Email/password sign-in is not enabled for this project. Please use Continue with Google.');
      } else {
        setAuthError(message);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handlePasswordReset = async (email: string) => {
    setAuthError(null);
    setAuthNotice(null);
    try {
      await sendPasswordResetEmail(auth, email);
      setAuthNotice(`Password reset link sent to ${email}.`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    }
  };

  const handleSignOut = async () => {
    setPinLocked(false);
    setPinEntry('');
    setPinError(null);
    if (isFirebaseSession) {
      await signOut(auth);
    }
    setProfile(null);
    setIsFirebaseSession(false);
    setAccounts([]);
    setTransactions([]);
    setBudgets([]);
    setGoals([]);
    setShares([]);
    setCurrentView('dashboard');
  };

  const handleCompleteOnboarding = async (params: {
    language: Language;
    monthStartDay: number;
    firstAccount: AccountItem;
    monthlyCapSen: number;
  }) => {
    if (!profile) return;
    const starterBudget: BudgetItem = {
      id: 'bdg_overall',
      ownerId: profile.uid,
      name: 'Overall Monthly Cap',
      category: 'All',
      limitSen: params.monthlyCapSen,
      rollover: true,
      isOverall: true,
      isDemo: !isFirebaseSession,
    };

    const nextProfile: UserProfile = {
      ...profile,
      language: params.language,
      monthStartDay: params.monthStartDay,
      onboardingCompleted: true,
    };

    if (isFirebaseSession) {
      await updateUserProfile(profile.uid, {
        language: params.language,
        monthStartDay: params.monthStartDay,
        onboardingCompleted: true,
      });
      await saveAccount(profile.uid, params.firstAccount, true);
      await saveBudget(profile.uid, starterBudget, true);
    }

    setProfile(nextProfile);
    setAccounts([params.firstAccount]);
    setBudgets([starterBudget]);
    setCurrentView('dashboard');
  };

  const handleSkipOnboardingDemo = async () => {
    if (!profile) return;
    if (isFirebaseSession) {
      const seeded = await seedDemoDataToFirestore(profile.uid);
      setAccounts(seeded.accounts);
      setTransactions(seeded.transactions);
      setBudgets(seeded.budgets);
      setGoals(seeded.goals);
      setShares(seeded.shares);
      setProfile({ ...profile, onboardingCompleted: true, isDemo: true });
    } else {
      setAccounts(createDemoAccounts(profile.uid));
      setTransactions(createDemoTransactions(profile.uid));
      setBudgets(createDemoBudgets(profile.uid));
      setGoals(createDemoGoals(profile.uid));
      setShares(createDemoShares(profile.uid));
      setProfile({ ...profile, onboardingCompleted: true, isDemo: true });
    }
    setCurrentView('dashboard');
  };

  const isViewer = profile?.role === 'viewer';

  const handleToggleLanguage = async () => {
    if (!profile) return;
    const nextLang: Language = profile.language === 'en' ? 'ms' : 'en';
    setProfile({ ...profile, language: nextLang });
    if (isFirebaseSession && !isViewer) {
      await updateUserProfile(profile.uid, { language: nextLang });
    }
  };

  const handleSaveTransaction = async (txn: TransactionItem) => {
    if (!profile || isViewer) return;
    const finalTxn: TransactionItem = { ...txn, isDemo: !isFirebaseSession };
    const updatedAccounts = accounts.map((acc) => {
      if (finalTxn.type === 'expense' && acc.id === finalTxn.accountId) {
        return { ...acc, balanceSen: acc.balanceSen - finalTxn.amountSen };
      }
      if (finalTxn.type === 'income' && acc.id === finalTxn.accountId) {
        return { ...acc, balanceSen: acc.balanceSen + finalTxn.amountSen };
      }
      if (finalTxn.type === 'transfer') {
        if (acc.id === finalTxn.accountId) {
          return { ...acc, balanceSen: acc.balanceSen - finalTxn.amountSen };
        }
        if (acc.id === finalTxn.toAccountId) {
          return { ...acc, balanceSen: acc.balanceSen + finalTxn.amountSen };
        }
      }
      return acc;
    });

    if (isFirebaseSession) {
      await saveTransaction(profile.uid, finalTxn, true);
      for (const acc of updatedAccounts) {
        if (acc.id === finalTxn.accountId || acc.id === finalTxn.toAccountId) {
          await saveAccount(profile.uid, acc, false);
        }
      }
    }

    setTransactions((prev) => [finalTxn, ...prev]);
    setAccounts(updatedAccounts);
  };

  const handleTrashToggle = async (ids: string[], trash: boolean) => {
    if (!profile || isViewer) return;
    const updated = transactions.map((t) => (ids.includes(t.id) ? { ...t, isTrashed: trash } : t));
    if (isFirebaseSession) {
      for (const t of updated) {
        if (ids.includes(t.id)) {
          await saveTransaction(profile.uid, t, false);
        }
      }
    }
    setTransactions(updated);
  };

  const handleDeletePermanent = async (ids: string[]) => {
    if (!profile || isViewer) return;
    if (isFirebaseSession) {
      for (const id of ids) {
        await deleteTransactionPermanently(profile.uid, id);
      }
    }
    setTransactions((prev) => prev.filter((t) => !ids.includes(t.id)));
  };

  const handleImportTransactions = async (imported: TransactionItem[]) => {
    if (!profile || isViewer || imported.length === 0) return;
    const tagged = imported.map((t) => ({ ...t, isDemo: !isFirebaseSession }));
    if (isFirebaseSession) {
      for (const t of tagged) {
        await saveTransaction(profile.uid, t, true);
      }
    }
    setTransactions((prev) => [...tagged, ...prev]);
  };

  const handleAddAccount = async (acc: AccountItem) => {
    if (!profile || isViewer) return;
    const nextAcc = { ...acc, isDemo: !isFirebaseSession };
    if (isFirebaseSession) {
      await saveAccount(profile.uid, nextAcc, true);
    }
    setAccounts((prev) => [...prev, nextAcc]);
  };

  const handleTransferFunds = async (params: {
    fromAccountId: string;
    toAccountId: string;
    amountSen: number;
    notes: string;
  }) => {
    if (!profile || isViewer) return;
    const fromAcc = accounts.find((a) => a.id === params.fromAccountId);
    const toAcc = accounts.find((a) => a.id === params.toAccountId);
    if (!fromAcc || !toAcc) return;

    const transferTxn: TransactionItem = {
      id: `txn_${Date.now()}`,
      ownerId: profile.uid,
      type: 'transfer',
      amountSen: params.amountSen,
      payee: `Transfer to ${toAcc.name}`,
      category: 'Transfer',
      accountId: fromAcc.id,
      accountName: fromAcc.name,
      toAccountId: toAcc.id,
      toAccountName: toAcc.name,
      date: '2026-12-13',
      notes: params.notes,
      sstSen: 0,
      lhdnCategory: 'none',
      receiptExtracted: false,
      isTrashed: false,
      isDemo: !isFirebaseSession,
    };

    await handleSaveTransaction(transferTxn);
  };

  const handleToggleRollover = async (val: boolean) => {
    if (!profile || isViewer) return;
    setProfile({ ...profile, rolloverBudget: val });
    if (isFirebaseSession) {
      await updateUserProfile(profile.uid, { rolloverBudget: val });
    }
  };

  const handleSaveBudget = async (budget: BudgetItem) => {
    if (!profile || isViewer) return;
    const existing = budgets.find((b) => b.category === budget.category);
    const finalBudget: BudgetItem = existing
      ? { ...existing, limitSen: budget.limitSen, rollover: budget.rollover }
      : { ...budget, isDemo: !isFirebaseSession };

    if (isFirebaseSession) {
      await saveBudget(profile.uid, finalBudget, !existing);
    }
    setBudgets((prev) =>
      existing
        ? prev.map((b) => (b.id === existing.id ? finalBudget : b))
        : [...prev, finalBudget],
    );
  };

  const handleSaveGoal = async (goal: SavingsGoalItem, isNew: boolean) => {
    if (!profile || isViewer) return;
    const finalGoal = { ...goal, isDemo: !isFirebaseSession };
    if (isFirebaseSession) {
      await saveGoal(profile.uid, finalGoal, isNew);
    }
    setGoals((prev) =>
      isNew ? [...prev, finalGoal] : prev.map((g) => (g.id === finalGoal.id ? finalGoal : g)),
    );
  };

  const handleSaveSettingsProfile = async (updates: {
    displayName: string;
    language: Language;
    monthStartDay: number;
    pinLockEnabled: boolean;
  }) => {
    if (!profile || isViewer) return;
    const initials =
      updates.displayName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() ?? '')
        .join('') || profile.initials;

    if (isFirebaseSession) {
      await updateUserProfile(profile.uid, updates);
    }
    setProfile({ ...profile, ...updates, initials });
  };

  const handleSavePinCode = async (pin: string) => {
    if (!profile) return;
    const hash = await hashPin(pin);
    try {
      localStorage.setItem(`duitku_pin_hash_${profile.uid}`, hash);
    } catch {
      // ignore
    }
  };

  const handleAddShare = async (share: ViewerShareItem) => {
    if (!profile || isViewer) return;
    if (isFirebaseSession) {
      await saveShare(profile.uid, share, true);
    }
    setShares((prev) => [...prev, share]);
  };

  const handleToggleShareStatus = async (share: ViewerShareItem) => {
    if (!profile || isViewer) return;
    const next: ViewerShareItem = {
      ...share,
      status: share.status === 'active' ? 'revoked' : 'active',
    };
    if (isFirebaseSession) {
      await saveShare(profile.uid, next, false);
    }
    setShares((prev) => prev.map((s) => (s.id === share.id ? next : s)));
  };

  const handleResetDemoData = async () => {
    if (!profile || isViewer) return;
    if (isFirebaseSession) {
      await resetUserDemoDataInFirestore(profile.uid);
    }
    setAccounts((prev) => prev.filter((a) => !a.isDemo));
    setTransactions((prev) => prev.filter((t) => !t.isDemo));
    setBudgets((prev) => prev.filter((b) => !b.isDemo));
    setGoals((prev) => prev.filter((g) => !g.isDemo));
    setProfile({ ...profile, isDemo: false });
  };

  const handleEraseAccount = async () => {
    if (!profile || isViewer) return;
    if (isFirebaseSession) {
      await eraseUserAccountInFirestore(profile.uid);
      await signOut(auth);
    }
    try {
      localStorage.removeItem(`duitku_pin_hash_${profile.uid}`);
    } catch {
      // ignore
    }
    setProfile(null);
    setIsFirebaseSession(false);
    setAccounts([]);
    setTransactions([]);
    setBudgets([]);
    setGoals([]);
    setShares([]);
  };

  const handleUpdateUserRole = async (uid: string, role: UserRole) => {
    if (!profile) return;
    const targetUser = directoryUsers.find((u) => u.uid === uid);
    if (isFirebaseSession && !uid.startsWith('demo_') && !uid.startsWith('u_')) {
      await adminUpdateUserRoleOrStatus(uid, { role });
      await writeAuditLog(profile.uid, profile.email, 'role_changed', targetUser?.email || uid);
    }
    setDirectoryUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, role } : u)));
    setAuditLogs((prev) => [
      {
        id: `log_${Date.now()}`,
        actorUid: profile.uid,
        actorEmail: profile.email,
        action: 'role_changed',
        target: targetUser?.email || uid,
        timestampLabel: '13/12/2026 Just now',
      },
      ...prev,
    ]);
  };

  const handleToggleUserStatus = async (uid: string, status: UserStatus) => {
    if (!profile) return;
    const targetUser = directoryUsers.find((u) => u.uid === uid);
    const actionName = status === 'suspended' ? 'user_suspended' : 'user_reactivated';
    if (isFirebaseSession && !uid.startsWith('demo_') && !uid.startsWith('u_')) {
      await adminUpdateUserRoleOrStatus(uid, { status });
      await writeAuditLog(profile.uid, profile.email, actionName, targetUser?.email || uid);
    }
    setDirectoryUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, status } : u)));
    setAuditLogs((prev) => [
      {
        id: `log_${Date.now()}`,
        actorUid: profile.uid,
        actorEmail: profile.email,
        action: actionName,
        target: targetUser?.email || uid,
        timestampLabel: '13/12/2026 Just now',
      },
      ...prev,
    ]);
  };

  const handleUnlockPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    const saved = localStorage.getItem(`duitku_pin_hash_${profile.uid}`);
    const attempt = await hashPin(pinEntry);
    if (attempt === saved) {
      setPinLocked(false);
      setPinEntry('');
      setPinError(null);
    } else {
      setPinError('Incorrect PIN. Please try again.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-gutter-xl">
        <div className="rounded-xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-xl border border-light-outline-variant/50 p-gutter-xl flex items-center gap-gutter-md shadow-md">
          <span className="material-symbols-outlined animate-spin text-light-primary dark:text-dark-primary">
            progress_activity
          </span>
          <span className="font-title text-title-md">Preparing Duitku...</span>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <LoginView
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailAuth={handleEmailAuth}
        onPasswordReset={handlePasswordReset}
        authError={authError}
        authNotice={authNotice}
        isSigningIn={isSigningIn}
      />
    );
  }

  if (pinLocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-gutter-md glass-mesh-auth">
        <form
          onSubmit={(e) => void handleUnlockPin(e)}
          className="max-w-sm w-full rounded-xl bg-light-surface-container-lowest/85 dark:bg-dark-surface-container/85 backdrop-blur-2xl border border-light-outline-variant/50 p-gutter-xl shadow-2xl flex flex-col gap-gutter-md text-center"
        >
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-primary-container text-light-on-primary-container mx-auto">
            <span className="material-symbols-outlined text-title-lg">lock</span>
          </span>
          <h1 className="font-headline text-title-lg">Unlock Duitku</h1>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Enter your app-level PIN for {profile.displayName}
          </p>
          {pinError && (
            <p className="font-label text-label-sm text-light-error dark:text-dark-error">{pinError}</p>
          )}
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={pinEntry}
            onChange={(e) => setPinEntry(e.target.value.replace(/\D/g, ''))}
            placeholder="••••"
            className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm text-center text-title-lg tracking-widest tabular-nums"
          />
          <button
            type="submit"
            className="w-full py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
          >
            Unlock
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="font-label text-label-sm text-light-on-surface-variant hover:underline"
          >
            Sign out instead
          </button>
        </form>
      </div>
    );
  }

  if (currentView === 'onboarding') {
    return (
      <OnboardingView
        ownerId={profile.uid}
        initialLanguage={profile.language}
        onComplete={handleCompleteOnboarding}
        onSkipDemo={handleSkipOnboardingDemo}
      />
    );
  }

  return (
    <>
      <ShellLayout
        profile={profile}
        currentView={currentView}
        onNavigate={setCurrentView}
        language={profile.language}
        onToggleLanguage={() => void handleToggleLanguage()}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onOpenQuickAdd={(scan = false) => {
          if (isViewer) return;
          setQuickAddScan(scan);
          setQuickAddOpen(true);
        }}
        onSignOut={() => void handleSignOut()}
        isViewer={Boolean(isViewer)}
        maintenanceBanner={systemSettings.maintenanceBanner}
      >
        {currentView === 'dashboard' && (
          <DashboardView
            profile={profile}
            language={profile.language}
            accounts={accounts}
            transactions={transactions}
            budgets={budgets}
            isViewer={Boolean(isViewer)}
            onNavigate={setCurrentView}
            onOpenQuickAdd={(scan = false) => {
              if (isViewer) return;
              setQuickAddScan(scan);
              setQuickAddOpen(true);
            }}
          />
        )}

        {currentView === 'transactions' && (
          <TransactionsView
            ownerId={profile.uid}
            transactions={transactions}
            accounts={accounts}
            isViewer={Boolean(isViewer)}
            onOpenQuickAdd={() => {
              if (isViewer) return;
              setQuickAddScan(false);
              setQuickAddOpen(true);
            }}
            onTrashToggle={handleTrashToggle}
            onDeletePermanent={handleDeletePermanent}
            onImportTransactions={handleImportTransactions}
          />
        )}

        {currentView === 'accounts' && (
          <AccountsView
            ownerId={profile.uid}
            accounts={accounts}
            isViewer={Boolean(isViewer)}
            onAddAccount={handleAddAccount}
            onTransferFunds={handleTransferFunds}
          />
        )}

        {(currentView === 'budgets' || currentView === 'goals') && (
          <BudgetsGoalsView
            ownerId={profile.uid}
            budgets={budgets}
            goals={goals}
            transactions={transactions}
            rolloverEnabled={profile.rolloverBudget}
            isViewer={Boolean(isViewer)}
            onToggleRollover={handleToggleRollover}
            onSaveBudget={handleSaveBudget}
            onSaveGoal={handleSaveGoal}
          />
        )}

        {currentView === 'reports' && (
          <ReportsView
            transactions={transactions}
            accounts={accounts}
            lhdnYear={systemSettings.lhdnReliefYear}
          />
        )}

        {currentView === 'insights' && (
          <InsightsView
            language={profile.language}
            accounts={accounts}
            transactions={transactions}
            budgets={budgets}
            goals={goals}
          />
        )}

        {currentView === 'settings' && (
          <SettingsView
            profile={profile}
            accounts={accounts}
            transactions={transactions}
            budgets={budgets}
            goals={goals}
            shares={shares}
            isViewer={Boolean(isViewer)}
            onSaveProfile={handleSaveSettingsProfile}
            onSavePinCode={handleSavePinCode}
            onAddShare={handleAddShare}
            onToggleShareStatus={handleToggleShareStatus}
            onLoadDemoData={handleSkipOnboardingDemo}
            onResetDemoData={handleResetDemoData}
            onEraseAccount={handleEraseAccount}
          />
        )}

        {currentView === 'admin' && (
          <AdminConsoleView
            profile={profile}
            users={directoryUsers}
            auditLogs={auditLogs}
            systemSettings={systemSettings}
            onUpdateUserRole={handleUpdateUserRole}
            onToggleUserStatus={handleToggleUserStatus}
            onUpdateSystemSettings={setSystemSettings}
            onBackToDashboard={() => setCurrentView('dashboard')}
          />
        )}
      </ShellLayout>

      {quickAddOpen && !isViewer && (
        <QuickAddModal
          ownerId={profile.uid}
          accounts={accounts}
          initialScanMode={quickAddScan}
          onClose={() => setQuickAddOpen(false)}
          onSave={handleSaveTransaction}
        />
      )}
    </>
  );
}
