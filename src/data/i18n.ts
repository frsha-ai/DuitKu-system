import { Language } from '../types';

export const TRANSLATIONS: Record<Language, Record<string, string>> = {
  en: {
    nav_dashboard: 'Dashboard',
    nav_transactions: 'Transactions',
    nav_accounts: 'Accounts',
    nav_budgets: 'Budgets',
    nav_goals: 'Goals',
    nav_reports: 'Reports',
    nav_insights: 'Insights (AI)',
    nav_settings: 'Settings',
    nav_admin: 'Admin Console',
    page_dashboard: 'Dashboard',
    page_transactions: 'Transactions',
    page_accounts: 'Accounts & Wallets',
    page_budgets: 'Budgets & Savings Goals',
    page_goals: 'Savings Goals',
    page_reports: 'Reports & LHDN Tax Relief (YA 2026)',
    page_insights: 'Ask Duitku AI',
    page_settings: 'Settings, Sharing & PDPA',
    page_admin: 'User Directory & Audit Logs',
    btn_scan: 'Scan Receipt',
    btn_quick_add: 'Quick Add',
    kpi_net_worth: 'Net Worth',
    kpi_income: 'This Month Income',
    kpi_expense: 'This Month Expense',
    kpi_savings: 'Savings Rate',
    section_spending: 'Spending Overview & Top Categories',
    section_recent_txns: 'Recent Transactions',
    section_budgets: 'Budget Status',
    section_accounts: 'Accounts & Wallets',
    section_ai: 'Ask Duitku AI',
  },
  ms: {
    nav_dashboard: 'Papan Pemuka',
    nav_transactions: 'Transaksi',
    nav_accounts: 'Akaun',
    nav_budgets: 'Bajet',
    nav_goals: 'Sasaran',
    nav_reports: 'Laporan',
    nav_insights: 'Wawasan (AI)',
    nav_settings: 'Tetapan',
    nav_admin: 'Konsol Admin',
    page_dashboard: 'Papan Pemuka',
    page_transactions: 'Transaksi',
    page_accounts: 'Akaun & E-Dompet',
    page_budgets: 'Bajet & Sasaran Simpanan',
    page_goals: 'Sasaran Simpanan',
    page_reports: 'Laporan & Pelepasan Cukai LHDN (YA 2026)',
    page_insights: 'Tanya Duitku AI',
    page_settings: 'Tetapan, Perkongsian & PDPA',
    page_admin: 'Direktori Pengguna & Log Audit',
    btn_scan: 'Imbas Resit',
    btn_quick_add: 'Tambah Pantas',
    kpi_net_worth: 'Nilai Bersih',
    kpi_income: 'Pendapatan Bulan Ini',
    kpi_expense: 'Perbelanjaan Bulan Ini',
    kpi_savings: 'Kadar Simpanan',
    section_spending: 'Ringkasan Perbelanjaan & Kategori',
    section_recent_txns: 'Transaksi Terkini',
    section_budgets: 'Status Bajet',
    section_accounts: 'Akaun & E-Dompet',
    section_ai: 'Tanya Duitku AI',
  },
};

export function formatMYR(sen: number, showSign?: boolean): string {
  const abs = Math.abs(sen) / 100;
  const formatted = abs.toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (showSign) {
    return sen >= 0 ? `+ RM ${formatted}` : `- RM ${formatted}`;
  }
  return sen < 0 ? `- RM ${formatted}` : `RM ${formatted}`;
}

export function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}
