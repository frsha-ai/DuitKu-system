import React, { useMemo, useState } from 'react';
import { MALAYSIAN_CATEGORIES } from '../data/seedData';
import {
  AuditLogItem,
  DirectoryUserItem,
  SystemSettingsItem,
  UserProfile,
  UserRole,
  UserStatus,
} from '../types';

interface AdminConsoleViewProps {
  profile: UserProfile;
  users: DirectoryUserItem[];
  auditLogs: AuditLogItem[];
  systemSettings: SystemSettingsItem;
  onUpdateUserRole: (uid: string, role: UserRole) => Promise<void>;
  onToggleUserStatus: (uid: string, status: UserStatus) => Promise<void>;
  onUpdateSystemSettings: (next: SystemSettingsItem) => void;
  onBackToDashboard: () => void;
}

type AdminSectionTab = 'all' | 'users' | 'categories' | 'audit' | 'analytics' | 'system';

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  profile,
  users,
  auditLogs,
  systemSettings,
  onUpdateUserRole,
  onToggleUserStatus,
  onUpdateSystemSettings,
  onBackToDashboard,
}) => {
  const [sectionTab, setSectionTab] = useState<AdminSectionTab>('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'suspended'>('all');
  const [roleModalUser, setRoleModalUser] = useState<DirectoryUserItem | null>(null);
  const [selectedRole, setSelectedRole] = useState<UserRole>('user');
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const isAdmin = profile.role === 'admin' || profile.role === 'super_admin';

  const suspendedCount = useMemo(
    () => users.filter((u) => u.status === 'suspended').length,
    [users],
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === 'suspended' && u.status !== 'suspended') return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter]);

  if (!isAdmin) {
    return (
      <section className="max-w-xl mx-auto rounded-xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-error/40 p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
        <span className="material-symbols-outlined text-display-lg text-light-error dark:text-dark-error">
          lock
        </span>
        <h2 className="font-headline text-headline-md">Role-Guarded Admin Console</h2>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Your current account ({profile.role}) does not have RBAC staff privileges. Sign in with an
          Admin account to manage users and audit logs.
        </p>
        <button
          type="button"
          onClick={onBackToDashboard}
          className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
        >
          Return to Dashboard
        </button>
      </section>
    );
  }

  const handleRoleSave = async () => {
    if (!roleModalUser) return;
    setBusyUid(roleModalUser.uid);
    try {
      await onUpdateUserRole(roleModalUser.uid, selectedRole);
      setRoleModalUser(null);
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Privacy Guard & Sub-Nav Strip */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-tertiary-container text-light-on-tertiary-container font-label text-label-sm">
            Privacy Guard: No Financial Data Visible
          </span>
          <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-warning-container dark:bg-dark-warning-container text-light-on-warning-container dark:text-dark-on-warning-container font-label text-label-sm">
            ENV: {profile.isDemo ? 'Emulator / Demo' : 'Live Firestore'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs">
          {(
            [
              { id: 'all', label: 'Overview', icon: 'dashboard' },
              { id: 'users', label: 'Users', icon: 'group' },
              { id: 'categories', label: 'Default Categories', icon: 'category' },
              { id: 'audit', label: 'Audit Logs', icon: 'history' },
              { id: 'system', label: 'System Settings', icon: 'tune' },
            ] as Array<{ id: AdminSectionTab; label: string; icon: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionTab(tab.id)}
              className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-sm transition-colors ${
                sectionTab === tab.id
                  ? 'bg-light-primary-container text-light-on-primary-container shadow-sm'
                  : 'bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 border border-light-outline-variant/40 text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                {tab.icon}
              </span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Aggregated Platform Metrics */}
      {(sectionTab === 'all' || sectionTab === 'analytics') && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
              Active Users
            </span>
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {1278 + users.filter((u) => u.status === 'active').length}
            </p>
          </article>
          <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
              Txns Today
            </span>
            <p className="font-headline text-headline-lg text-light-primary dark:text-dark-primary tabular-nums">
              4,912
            </p>
          </article>
          <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
              Gemini AI Calls
            </span>
            <p className="font-headline text-headline-lg text-light-tertiary dark:text-dark-tertiary tabular-nums">
              642
            </p>
          </article>
          <article className="h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg">
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant block">
              Suspended
            </span>
            <p className="font-headline text-headline-lg text-light-error dark:text-dark-error tabular-nums">
              {suspendedCount}
            </p>
          </article>
        </section>
      )}

      {/* Users Directory (Metadata Only) */}
      {(sectionTab === 'all' || sectionTab === 'users') && (
        <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 overflow-hidden shadow-sm">
          <div className="p-gutter-lg border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-wrap items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Users (Metadata Only)
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Balances &amp; transactions restricted by Security Rules
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <div className="relative">
                <span
                  className="material-symbols-outlined absolute left-gutter-sm top-2 text-light-on-surface-variant pointer-events-none text-title-md"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search users..."
                  aria-label="Search users"
                  className="rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant pl-9 pr-gutter-md py-gutter-xs text-body-sm text-light-on-surface dark:text-dark-on-surface"
                />
              </div>
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm ${
                  statusFilter === 'all'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                All Roles ({users.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('suspended')}
                className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm ${
                  statusFilter === 'suspended'
                    ? 'bg-light-error text-light-on-error'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                Suspended ({suspendedCount})
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant/40 bg-light-surface-container-low/60 dark:bg-dark-surface-container-high/60">
                  <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Display Name
                  </th>
                  <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Email
                  </th>
                  <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Role
                  </th>
                  <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Status
                  </th>
                  <th className="p-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/30">
                {filteredUsers.map((u) => {
                  const isProtected = u.role === 'super_admin';
                  return (
                    <tr key={u.uid}>
                      <td className="p-gutter-md font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {u.displayName}
                      </td>
                      <td className="p-gutter-md font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {u.email}
                      </td>
                      <td className="p-gutter-md font-label text-label-sm">{u.role}</td>
                      <td className="p-gutter-md">
                        <span
                          className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                            u.status === 'active'
                              ? 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                              : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="p-gutter-md text-right">
                        {isProtected ? (
                          <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Protected
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-gutter-md">
                            <button
                              type="button"
                              disabled={busyUid === u.uid}
                              onClick={() => {
                                setRoleModalUser(u);
                                setSelectedRole(u.role);
                              }}
                              className="font-label text-label-md text-light-primary dark:text-dark-primary hover:underline"
                            >
                              Change role
                            </button>
                            <button
                              type="button"
                              disabled={busyUid === u.uid}
                              onClick={async () => {
                                setBusyUid(u.uid);
                                await onToggleUserStatus(
                                  u.uid,
                                  u.status === 'active' ? 'suspended' : 'active',
                                );
                                setBusyUid(null);
                              }}
                              className={`font-label text-label-md hover:underline ${
                                u.status === 'active'
                                  ? 'text-light-error dark:text-dark-error'
                                  : 'text-light-success dark:text-dark-success'
                              }`}
                            >
                              {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Bottom Bento: Audit Logs + Default Categories + System Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        {(sectionTab === 'all' || sectionTab === 'audit') && (
          <section className="lg:col-span-6 h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Recent Audit Logs
              </h2>
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Server-written only
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant max-h-52 overflow-y-auto">
              {auditLogs.map((log) => (
                <p key={log.id}>
                  {log.timestampLabel} • {log.action} • actor: {log.actorEmail}
                  {log.target ? ` → ${log.target}` : ''}
                </p>
              ))}
            </div>
          </section>
        )}

        {(sectionTab === 'all' || sectionTab === 'categories') && (
          <section className="lg:col-span-3 h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Malaysian Templates
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-xs">
                23 Expense • 9 Income defaults
              </p>
            </div>
            <div className="flex flex-wrap gap-gutter-xs">
              {MALAYSIAN_CATEGORIES.slice(0, 6).map((c) => (
                <span
                  key={c.label}
                  className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-label-sm"
                >
                  {c.label}
                </span>
              ))}
            </div>
          </section>
        )}

        {(sectionTab === 'all' || sectionTab === 'system') && (
          <section className="lg:col-span-3 h-full rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col justify-between gap-gutter-sm">
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              System Settings
            </h2>
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Gemini AI Quota
                </span>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={systemSettings.geminiQuotaPerDay}
                  onChange={(e) =>
                    onUpdateSystemSettings({
                      ...systemSettings,
                      geminiQuotaPerDay: Math.max(5, Number(e.target.value) || 20),
                    })
                  }
                  aria-label="Gemini AI daily quota"
                  className="w-20 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-xs py-0.5 text-right font-label text-label-sm tabular-nums"
                />
              </div>
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  LHDN Relief Year
                </span>
                <select
                  value={systemSettings.lhdnReliefYear}
                  onChange={(e) =>
                    onUpdateSystemSettings({
                      ...systemSettings,
                      lhdnReliefYear: e.target.value,
                    })
                  }
                  aria-label="LHDN Relief Year"
                  className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-xs py-0.5 font-label text-label-sm"
                >
                  <option value="YA 2026">YA 2026</option>
                  <option value="YA 2025">YA 2025</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Maintenance Banner
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSystemSettings({
                      ...systemSettings,
                      maintenanceBanner: !systemSettings.maintenanceBanner,
                    })
                  }
                  className={`px-gutter-sm py-0.5 rounded-full font-label text-label-sm ${
                    systemSettings.maintenanceBanner
                      ? 'bg-light-warning-container text-light-on-warning-container'
                      : 'bg-light-success-container text-light-on-success-container'
                  }`}
                >
                  {systemSettings.maintenanceBanner ? 'On' : 'Off'}
                </button>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Role Change Modal */}
      {roleModalUser && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-gutter-md">
          <div className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 p-gutter-lg flex flex-col gap-gutter-md shadow-2xl">
            <h3 className="font-headline text-title-lg">Change RBAC Role</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Update role for <strong>{roleModalUser.displayName}</strong> ({roleModalUser.email})
            </p>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as UserRole)}
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm text-body-md"
            >
              <option value="user">user</option>
              <option value="viewer">viewer</option>
              <option value="admin">admin</option>
            </select>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setRoleModalUser(null)}
                className="px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyUid === roleModalUser.uid}
                onClick={() => void handleRoleSave()}
                className="px-gutter-lg py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
              >
                Save Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
