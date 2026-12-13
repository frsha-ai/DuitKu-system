export type Language = 'en' | 'ms';
export type UserRole = 'user' | 'viewer' | 'admin' | 'super_admin';
export type UserStatus = 'active' | 'suspended';
export type AppView =
  | 'login'
  | 'onboarding'
  | 'dashboard'
  | 'transactions'
  | 'accounts'
  | 'budgets'
  | 'goals'
  | 'reports'
  | 'insights'
  | 'settings'
  | 'admin';

export type AccountType = 'bank' | 'savings' | 'ewallet' | 'cash' | 'credit';
export type ColorVariant = 'primary' | 'secondary' | 'tertiary' | 'warning' | 'error' | 'neutral';
export type TransactionType = 'expense' | 'income' | 'transfer';
export type LhdnCategory = 'none' | 'lifestyle' | 'epf_insurance' | 'medical' | 'zakat';
export type DatePreset = 'this_month' | 'last_month' | 'last_3_months' | 'this_year';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  initials: string;
  language: Language;
  monthStartDay: number;
  pinLockEnabled: boolean;
  rolloverBudget: boolean;
  onboardingCompleted: boolean;
  role: UserRole;
  status: UserStatus;
  isDemo: boolean;
  pdpaConsent: boolean;
}

export interface AccountItem {
  id: string;
  ownerId: string;
  name: string;
  provider: string;
  subtitle: string;
  type: AccountType;
  balanceSen: number;
  creditLimitSen: number;
  includeInNetWorth: boolean;
  icon: string;
  colorVariant: ColorVariant;
  isDemo: boolean;
}

export interface TransactionItem {
  id: string;
  ownerId: string;
  type: TransactionType;
  amountSen: number;
  payee: string;
  category: string;
  accountId: string;
  accountName: string;
  toAccountId: string;
  toAccountName: string;
  date: string; // YYYY-MM-DD
  notes: string;
  sstSen: number;
  lhdnCategory: LhdnCategory;
  receiptExtracted: boolean;
  isTrashed: boolean;
  isDemo: boolean;
}

export interface BudgetItem {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  limitSen: number;
  rollover: boolean;
  isOverall: boolean;
  isDemo: boolean;
}

export interface SavingsGoalItem {
  id: string;
  ownerId: string;
  name: string;
  targetSen: number;
  savedSen: number;
  monthlyContributionSen: number;
  targetDate: string;
  linkedAccountName: string;
  icon: string;
  colorVariant: 'primary' | 'secondary' | 'tertiary';
  isDemo: boolean;
}

export interface ViewerShareItem {
  id: string;
  ownerId: string;
  viewerEmail: string;
  viewerName: string;
  includeReceipts: boolean;
  status: 'active' | 'revoked';
}

export interface DirectoryUserItem {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export interface AuditLogItem {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  target: string;
  timestampLabel: string;
}

export interface SystemSettingsItem {
  geminiQuotaPerDay: number;
  lhdnReliefYear: string;
  maintenanceBanner: boolean;
}

export interface ReceiptExtractionResult {
  payee: string;
  amountSen: number;
  date: string;
  category: string;
  accountName: string;
  sstSen: number;
  lhdnCategory: LhdnCategory;
  confidence: number;
  notes: string;
}
