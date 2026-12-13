import React, { useState } from 'react';
import {
  AccountItem,
  BudgetItem,
  Language,
  SavingsGoalItem,
  TransactionItem,
  UserProfile,
  ViewerShareItem,
} from '../types';

interface SettingsViewProps {
  profile: UserProfile;
  accounts: AccountItem[];
  transactions: TransactionItem[];
  budgets: BudgetItem[];
  goals: SavingsGoalItem[];
  shares: ViewerShareItem[];
  isViewer: boolean;
  onSaveProfile: (updates: {
    displayName: string;
    language: Language;
    monthStartDay: number;
    pinLockEnabled: boolean;
  }) => Promise<void>;
  onSavePinCode: (pin: string) => Promise<void>;
  onAddShare: (share: ViewerShareItem) => Promise<void>;
  onToggleShareStatus: (share: ViewerShareItem) => Promise<void>;
  onLoadDemoData: () => Promise<void>;
  onResetDemoData: () => Promise<void>;
  onEraseAccount: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  accounts,
  transactions,
  budgets,
  goals,
  shares,
  isViewer,
  onSaveProfile,
  onSavePinCode,
  onAddShare,
  onToggleShareStatus,
  onLoadDemoData,
  onResetDemoData,
  onEraseAccount,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [language, setLanguage] = useState<Language>(profile.language);
  const [monthStartDay, setMonthStartDay] = useState(profile.monthStartDay);
  const [pinLockEnabled, setPinLockEnabled] = useState(profile.pinLockEnabled);
  const [pinInput, setPinInput] = useState('');
  const [showPinModal, setShowPinModal] = useState(false);

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteReceipts, setInviteReceipts] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSaveChanges = async () => {
    if (isViewer) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onSaveProfile({
        displayName: displayName.trim() || profile.displayName,
        language,
        monthStartDay: Math.min(28, Math.max(1, Number(monthStartDay) || 1)),
        pinLockEnabled,
      });
      setFeedback('Settings saved.');
    } finally {
      setBusy(false);
    }
  };

  const handlePinToggle = (checked: boolean) => {
    setPinLockEnabled(checked);
    if (checked) {
      setShowPinModal(true);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(pinInput)) return;
    await onSavePinCode(pinInput);
    setPinInput('');
    setShowPinModal(false);
    setFeedback('App-level PIN updated locally.');
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setBusy(true);
    try {
      await onAddShare({
        id: `share_${Date.now()}`,
        ownerId: profile.uid,
        viewerEmail: inviteEmail.trim().toLowerCase(),
        viewerName: inviteName.trim() || inviteEmail.split('@')[0],
        includeReceipts: inviteReceipts,
        status: 'active',
      });
      setInviteEmail('');
      setInviteName('');
      setInviteReceipts(false);
      setShowInviteModal(false);
      setFeedback('Viewer invitation activated.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportPDPA = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      compliance: 'PDPA 2010 Malaysia',
      profile,
      accounts,
      transactions,
      budgets,
      goals,
      shares,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `duitku-pdpa-export-${profile.uid}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('PDPA JSON data export downloaded.');
  };

  const handleConfirmDelete = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    setBusy(true);
    try {
      await onEraseAccount();
    } finally {
      setBusy(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <div className="max-w-5xl w-full mx-auto flex flex-col gap-gutter-lg">
      {/* Action Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Manage regional preferences, household Viewer access, demo data, and PDPA 2010 rights
          </p>
        </div>
        {!isViewer && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSaveChanges()}
            className="px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg shadow-sm disabled:opacity-50"
          >
            {busy ? 'Saving...' : 'Save Changes'}
          </button>
        )}
      </div>

      {feedback && (
        <div className="rounded-lg bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container px-gutter-md py-gutter-sm font-label text-label-md">
          {feedback}
        </div>
      )}

      {/* Profile & Regional Preferences */}
      <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
          Profile &amp; Regional Preferences
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Display Name
            </span>
            <input
              type="text"
              disabled={isViewer}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface disabled:opacity-60"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              Language
            </span>
            <select
              disabled={isViewer}
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface disabled:opacity-60"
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
              disabled={isViewer}
              min={1}
              max={28}
              value={monthStartDay}
              onChange={(e) => setMonthStartDay(Number(e.target.value))}
              className="rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums disabled:opacity-60"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
          <div>
            <p className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
              PWA App-Level PIN Lock
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Hashed locally on this device
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            {pinLockEnabled && !isViewer && (
              <button
                type="button"
                onClick={() => setShowPinModal(true)}
                className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
              >
                Set PIN
              </button>
            )}
            <input
              type="checkbox"
              disabled={isViewer}
              checked={pinLockEnabled}
              onChange={(e) => handlePinToggle(e.target.checked)}
              aria-label="Enable PWA PIN lock"
              className="rounded-sm border-light-outline-variant text-light-primary w-5 h-5"
            />
          </div>
        </div>
      </section>

      {/* Viewer Sharing */}
      <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Read-Only Sharing (Viewer Role)
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Invite a spouse or partner to view your dashboard and reports
            </p>
          </div>
          {!isViewer && (
            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="px-gutter-md py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
            >
              Invite Viewer
            </button>
          )}
        </div>

        {shares.length === 0 ? (
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No active viewer invitations.
          </p>
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            {shares.map((s) => (
              <div
                key={s.id}
                className="rounded-lg bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/60 border border-light-outline-variant/40 dark:border-dark-outline-variant/40 p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm"
              >
                <div>
                  <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {s.viewerName} ({s.viewerEmail})
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {s.status === 'active' ? 'Active Viewer' : 'Revoked'} • Receipt attachments:{' '}
                    {s.includeReceipts ? 'On' : 'Off'}
                  </p>
                </div>
                {!isViewer && (
                  <button
                    type="button"
                    onClick={() => void onToggleShareStatus(s)}
                    className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-sm ${
                      s.status === 'active'
                        ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                        : 'bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container'
                    }`}
                  >
                    {s.status === 'active' ? 'Revoke Access' : 'Restore Access'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Demo Data Seeder */}
      {!isViewer && (
        <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Demo Data Seeder
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Generates 6 months of Malaysian sample data flagged isDemo: true
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await onLoadDemoData();
                setBusy(false);
                setFeedback('6 months of Malaysian demo data loaded.');
              }}
              className="px-gutter-md py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50"
            >
              Load Demo Data
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await onResetDemoData();
                setBusy(false);
                setFeedback('Demo items cleared.');
              }}
              className="px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md disabled:opacity-50"
            >
              Reset Demo Data
            </button>
          </div>
        </section>
      )}

      {/* PDPA 2010 Data Export & Erasure */}
      <section className="rounded-xl bg-light-surface-container-lowest/75 dark:bg-dark-surface-container/75 backdrop-blur-xl border border-light-error/40 p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h2 className="font-title text-title-lg text-light-error dark:text-dark-error">
            PDPA 2010 Privacy &amp; Erasure
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Export all personal records (JSON) or permanently erase your account
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleExportPDPA}
            className="px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-label text-label-md"
          >
            Export My Data
          </button>
          {!isViewer && (
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="px-gutter-md py-gutter-sm rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error font-label text-label-md"
            >
              Delete Account
            </button>
          )}
        </div>
      </section>

      {/* Invite Viewer Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-gutter-md">
          <form
            onSubmit={handleInviteSubmit}
            className="w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
          >
            <h3 className="font-headline text-title-lg">Invite Read-Only Viewer</h3>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Viewer Name</span>
              <input
                type="text"
                required
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="e.g. Mei Ling Tan"
                className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm text-body-md"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md">Viewer Email</span>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="partner@duitku.test"
                className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm text-body-md"
              />
            </label>
            <label className="flex items-center gap-gutter-sm">
              <input
                type="checkbox"
                checked={inviteReceipts}
                onChange={(e) => setInviteReceipts(e.target.checked)}
                className="rounded-sm border-light-outline-variant text-light-primary"
              />
              <span className="font-body text-body-sm">Include receipt attachments</span>
            </label>
            <div className="flex justify-end gap-gutter-sm pt-gutter-sm">
              <button
                type="button"
                onClick={() => setShowInviteModal(false)}
                className="px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-gutter-lg py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
              >
                Send Invite
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PIN Modal */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-gutter-md">
          <form
            onSubmit={handlePinSubmit}
            className="w-full max-w-sm rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
          >
            <h3 className="font-headline text-title-lg">Set App-Level PIN</h3>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Enter 4 to 6 digits. Your PIN is hashed locally on this device.
            </p>
            <input
              type="password"
              inputMode="numeric"
              pattern="\d{4,6}"
              maxLength={6}
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="e.g. 1234"
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm text-body-md tracking-widest tabular-nums"
            />
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                className="px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-gutter-lg py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
              >
                Save PIN
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PDPA Account Erasure Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-gutter-md">
          <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-error/60 p-gutter-lg flex flex-col gap-gutter-md shadow-2xl">
            <h3 className="font-headline text-title-lg text-light-error dark:text-dark-error">
              Permanently Delete Account
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Under PDPA 2010 right to erasure, all your accounts, transactions, budgets, goals, and
              shared access will be deleted immediately. Type <strong>DELETE</strong> to confirm.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE"
              className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm text-body-md"
            />
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmText('');
                }}
                className="px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                onClick={() => void handleConfirmDelete()}
                className="px-gutter-lg py-gutter-xs rounded-full bg-light-error text-light-on-error font-label text-label-md disabled:opacity-40"
              >
                Erase Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
