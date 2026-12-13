import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  createDemoAccounts,
  createDemoBudgets,
  createDemoGoals,
  createDemoShares,
  createDemoTransactions,
} from '../data/seedData';
import {
  AccountItem,
  AuditLogItem,
  BudgetItem,
  DirectoryUserItem,
  SavingsGoalItem,
  SystemSettingsItem,
  TransactionItem,
  UserProfile,
  UserRole,
  UserStatus,
  ViewerShareItem,
} from '../types';

function clampStr(val: string, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128) || `id_${Date.now()}`;
}

export async function loadUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    let email = '';
    try {
      const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'info'));
      if (privSnap.exists()) {
        email = String(privSnap.data().email ?? '');
      }
    } catch {
      // ignore if private info not created yet
    }
    const displayName = String(data.displayName ?? 'Duitku User');
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? '')
      .join('') || 'DU';
    return {
      uid: String(data.uid ?? uid),
      displayName,
      email,
      initials,
      language: data.language === 'ms' ? 'ms' : 'en',
      monthStartDay: Number(data.monthStartDay ?? 1),
      pinLockEnabled: Boolean(data.pinLockEnabled),
      rolloverBudget: Boolean(data.rolloverBudget),
      onboardingCompleted: Boolean(data.onboardingCompleted),
      role: (data.role as UserRole) ?? 'user',
      status: (data.status as UserStatus) ?? 'active',
      isDemo: Boolean(data.isDemo),
      pdpaConsent: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrEnsureUserProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  pdpaConsent: boolean;
}): Promise<UserProfile> {
  const uid = safeId(params.uid);
  const path = `users/${uid}`;
  const existing = await loadUserProfile(uid);
  if (existing) return existing;

  const displayName = clampStr(params.displayName || 'Duitku User', 80) || 'Duitku User';
  const email = clampStr(params.email || 'user@duitku.test', 160);
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('') || 'DU';

  try {
    await setDoc(doc(db, 'users', uid), {
      uid,
      displayName,
      language: 'en',
      monthStartDay: 1,
      pinLockEnabled: false,
      rolloverBudget: true,
      onboardingCompleted: false,
      role: 'user',
      status: 'active',
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'users', uid, 'private', 'info'), {
      uid,
      email,
      pdpaConsent: Boolean(params.pdpaConsent),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid,
    displayName,
    email,
    initials,
    language: 'en',
    monthStartDay: 1,
    pinLockEnabled: false,
    rolloverBudget: true,
    onboardingCompleted: false,
    role: 'user',
    status: 'active',
    isDemo: false,
    pdpaConsent: Boolean(params.pdpaConsent),
  };
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'displayName' | 'language' | 'monthStartDay' | 'pinLockEnabled' | 'rolloverBudget' | 'onboardingCompleted' | 'isDemo'
    >
  >,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.displayName !== undefined) payload.displayName = clampStr(updates.displayName, 80) || 'Duitku User';
    if (updates.language !== undefined) payload.language = updates.language === 'ms' ? 'ms' : 'en';
    if (updates.monthStartDay !== undefined) {
      payload.monthStartDay = Math.min(28, Math.max(1, Math.round(updates.monthStartDay)));
    }
    if (updates.pinLockEnabled !== undefined) payload.pinLockEnabled = Boolean(updates.pinLockEnabled);
    if (updates.rolloverBudget !== undefined) payload.rolloverBudget = Boolean(updates.rolloverBudget);
    if (updates.onboardingCompleted !== undefined) payload.onboardingCompleted = Boolean(updates.onboardingCompleted);
    if (updates.isDemo !== undefined) payload.isDemo = Boolean(updates.isDemo);

    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserFinancialData(uid: string): Promise<{
  accounts: AccountItem[];
  transactions: TransactionItem[];
  budgets: BudgetItem[];
  goals: SavingsGoalItem[];
  shares: ViewerShareItem[];
}> {
  try {
    const [accSnap, txnSnap, bdgSnap, goalSnap, shareSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'accounts'), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'users', uid, 'transactions'), where('ownerId', '==', uid), limit(150))),
      getDocs(query(collection(db, 'users', uid, 'budgets'), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'users', uid, 'goals'), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'users', uid, 'shares'), where('ownerId', '==', uid), limit(30))),
    ]);

    const accounts = accSnap.docs.map((d) => d.data() as AccountItem);
    const transactions = txnSnap.docs
      .map((d) => d.data() as TransactionItem)
      .sort((a, b) => b.date.localeCompare(a.date));
    const budgets = bdgSnap.docs.map((d) => d.data() as BudgetItem);
    const goals = goalSnap.docs.map((d) => d.data() as SavingsGoalItem);
    const shares = shareSnap.docs.map((d) => d.data() as ViewerShareItem);

    return { accounts, transactions, budgets, goals, shares };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}`);
  }
}

export async function saveAccount(uid: string, account: AccountItem, isNew: boolean): Promise<void> {
  const id = safeId(account.id);
  const path = `users/${uid}/accounts/${id}`;
  try {
    const payload = {
      id,
      ownerId: uid,
      name: clampStr(account.name, 80) || 'Account',
      provider: clampStr(account.provider, 60) || 'Bank',
      subtitle: clampStr(account.subtitle, 100),
      type: account.type,
      balanceSen: Math.round(account.balanceSen),
      creditLimitSen: Math.max(0, Math.round(account.creditLimitSen)),
      includeInNetWorth: Boolean(account.includeInNetWorth),
      icon: clampStr(account.icon, 40) || 'account_balance',
      colorVariant: account.colorVariant,
      isDemo: Boolean(account.isDemo),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'accounts', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'accounts', id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function saveTransaction(uid: string, txn: TransactionItem, isNew: boolean): Promise<void> {
  const id = safeId(txn.id);
  const path = `users/${uid}/transactions/${id}`;
  try {
    const payload = {
      id,
      ownerId: uid,
      type: txn.type,
      amountSen: Math.max(1, Math.round(txn.amountSen)),
      payee: clampStr(txn.payee, 120) || 'Transaction',
      category: clampStr(txn.category, 60) || 'General',
      accountId: clampStr(txn.accountId, 128) || 'acc_default',
      accountName: clampStr(txn.accountName, 80) || 'Account',
      toAccountId: clampStr(txn.toAccountId, 128),
      toAccountName: clampStr(txn.toAccountName, 80),
      date: /^\d{4}-\d{2}-\d{2}$/.test(txn.date) ? txn.date : '2026-12-13',
      notes: clampStr(txn.notes, 300),
      sstSen: Math.max(0, Math.round(txn.sstSen)),
      lhdnCategory: txn.lhdnCategory,
      receiptExtracted: Boolean(txn.receiptExtracted),
      isTrashed: Boolean(txn.isTrashed),
      isDemo: Boolean(txn.isDemo),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'transactions', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'transactions', id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteTransactionPermanently(uid: string, txnId: string): Promise<void> {
  const id = safeId(txnId);
  const path = `users/${uid}/transactions/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'transactions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBudget(uid: string, budget: BudgetItem, isNew: boolean): Promise<void> {
  const id = safeId(budget.id);
  const path = `users/${uid}/budgets/${id}`;
  try {
    const payload = {
      id,
      ownerId: uid,
      name: clampStr(budget.name, 80) || 'Budget',
      category: clampStr(budget.category, 60) || 'All',
      limitSen: Math.max(100, Math.round(budget.limitSen)),
      rollover: Boolean(budget.rollover),
      isOverall: Boolean(budget.isOverall),
      isDemo: Boolean(budget.isDemo),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'budgets', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'budgets', id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function saveGoal(uid: string, goal: SavingsGoalItem, isNew: boolean): Promise<void> {
  const id = safeId(goal.id);
  const path = `users/${uid}/goals/${id}`;
  try {
    const payload = {
      id,
      ownerId: uid,
      name: clampStr(goal.name, 80) || 'Goal',
      targetSen: Math.max(100, Math.round(goal.targetSen)),
      savedSen: Math.max(0, Math.round(goal.savedSen)),
      monthlyContributionSen: Math.max(0, Math.round(goal.monthlyContributionSen)),
      targetDate: clampStr(goal.targetDate, 30) || 'Dec 2028',
      linkedAccountName: clampStr(goal.linkedAccountName, 80),
      icon: clampStr(goal.icon, 40) || 'savings',
      colorVariant: goal.colorVariant,
      isDemo: Boolean(goal.isDemo),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'goals', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'goals', id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function saveShare(uid: string, share: ViewerShareItem, isNew: boolean): Promise<void> {
  const id = safeId(share.id);
  const path = `users/${uid}/shares/${id}`;
  try {
    const payload = {
      id,
      ownerId: uid,
      viewerEmail: clampStr(share.viewerEmail, 160),
      viewerName: clampStr(share.viewerName, 80) || 'Viewer',
      includeReceipts: Boolean(share.includeReceipts),
      status: share.status,
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'shares', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'shares', id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function seedDemoDataToFirestore(uid: string): Promise<{
  accounts: AccountItem[];
  transactions: TransactionItem[];
  budgets: BudgetItem[];
  goals: SavingsGoalItem[];
  shares: ViewerShareItem[];
}> {
  const accounts = createDemoAccounts(uid);
  const transactions = createDemoTransactions(uid);
  const budgets = createDemoBudgets(uid);
  const goals = createDemoGoals(uid);
  const shares = createDemoShares(uid);

  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    accounts.forEach((acc) => {
      batch.set(doc(db, 'users', uid, 'accounts', acc.id), {
        ...acc,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    transactions.forEach((txn) => {
      batch.set(doc(db, 'users', uid, 'transactions', txn.id), {
        ...txn,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    budgets.forEach((bdg) => {
      batch.set(doc(db, 'users', uid, 'budgets', bdg.id), {
        ...bdg,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    goals.forEach((goal) => {
      batch.set(doc(db, 'users', uid, 'goals', goal.id), {
        ...goal,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    shares.forEach((share) => {
      batch.set(doc(db, 'users', uid, 'shares', share.id), {
        ...share,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    batch.update(doc(db, 'users', uid), {
      onboardingCompleted: true,
      isDemo: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { accounts, transactions, budgets, goals, shares };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetUserDemoDataInFirestore(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    const existing = await loadUserFinancialData(uid);
    const batch = writeBatch(db);
    existing.accounts.filter((a) => a.isDemo).forEach((a) => batch.delete(doc(db, 'users', uid, 'accounts', a.id)));
    existing.transactions.filter((t) => t.isDemo).forEach((t) => batch.delete(doc(db, 'users', uid, 'transactions', t.id)));
    existing.budgets.filter((b) => b.isDemo).forEach((b) => batch.delete(doc(db, 'users', uid, 'budgets', b.id)));
    existing.goals.filter((g) => g.isDemo).forEach((g) => batch.delete(doc(db, 'users', uid, 'goals', g.id)));
    batch.update(doc(db, 'users', uid), { isDemo: false, updatedAt: serverTimestamp() });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function eraseUserAccountInFirestore(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    const existing = await loadUserFinancialData(uid);
    const batch = writeBatch(db);
    existing.accounts.forEach((a) => batch.delete(doc(db, 'users', uid, 'accounts', a.id)));
    existing.transactions.forEach((t) => batch.delete(doc(db, 'users', uid, 'transactions', t.id)));
    existing.budgets.forEach((b) => batch.delete(doc(db, 'users', uid, 'budgets', b.id)));
    existing.goals.forEach((g) => batch.delete(doc(db, 'users', uid, 'goals', g.id)));
    existing.shares.forEach((s) => batch.delete(doc(db, 'users', uid, 'shares', s.id)));
    batch.delete(doc(db, 'users', uid, 'private', 'info'));
    batch.delete(doc(db, 'users', uid));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadAdminDirectoryAndLogs(): Promise<{
  users: DirectoryUserItem[];
  logs: AuditLogItem[];
  settings: SystemSettingsItem | null;
}> {
  try {
    const [usersSnap, logsSnap, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(50))),
      getDocs(query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(25))),
      getDoc(doc(db, 'systemSettings', 'global')),
    ]);

    const users: DirectoryUserItem[] = await Promise.all(
      usersSnap.docs.map(async (d) => {
        const data = d.data();
        let email = 'verified-user@duitku';
        try {
          const priv = await getDoc(doc(db, 'users', d.id, 'private', 'info'));
          if (priv.exists()) email = String(priv.data().email ?? email);
        } catch {
          // ignore
        }
        return {
          uid: d.id,
          displayName: String(data.displayName ?? 'User'),
          email,
          role: (data.role as UserRole) ?? 'user',
          status: (data.status as UserStatus) ?? 'active',
        };
      }),
    );

    const logs: AuditLogItem[] = logsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        actorUid: String(data.actorUid ?? ''),
        actorEmail: String(data.actorEmail ?? ''),
        action: String(data.action ?? ''),
        target: String(data.target ?? ''),
        timestampLabel: 'Synced',
      };
    });

    const settings = settingsSnap.exists()
      ? {
          geminiQuotaPerDay: Number(settingsSnap.data().geminiQuotaPerDay ?? 20),
          lhdnReliefYear: String(settingsSnap.data().lhdnReliefYear ?? 'YA 2026'),
          maintenanceBanner: Boolean(settingsSnap.data().maintenanceBanner),
        }
      : null;

    return { users, logs, settings };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function writeAuditLog(
  actorUid: string,
  actorEmail: string,
  action: string,
  target: string,
): Promise<void> {
  const id = safeId(`log_${Date.now()}`);
  const path = `auditLogs/${id}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      actorUid: clampStr(actorUid, 128),
      actorEmail: clampStr(actorEmail, 160),
      action: clampStr(action, 60),
      target: clampStr(target, 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminUpdateUserRoleOrStatus(
  targetUid: string,
  updates: { role?: UserRole; status?: UserStatus },
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
