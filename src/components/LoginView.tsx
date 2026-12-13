import React, { useState } from 'react';

interface LoginViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onGoogleSignIn: (pdpaConsent: boolean) => Promise<void>;
  onEmailAuth: (params: {
    email: string;
    password: string;
    mode: 'signin' | 'signup';
    pdpaConsent: boolean;
  }) => Promise<void>;
  onPasswordReset: (email: string) => Promise<void>;
  authError: string | null;
  authNotice: string | null;
  isSigningIn: boolean;
}

export const LoginView: React.FC<LoginViewProps> = ({
  isDark,
  onToggleTheme,
  onGoogleSignIn,
  onEmailAuth,
  onPasswordReset,
  authError,
  authNotice,
  isSigningIn,
}) => {
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pdpaChecked, setPdpaChecked] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);
  const [infoModal, setInfoModal] = useState<'privacy' | 'terms' | 'reset' | null>(null);
  const [resetEmail, setResetEmail] = useState('');

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!pdpaChecked) {
      setLocalError('Please accept the PDPA 2010 Privacy Policy to continue.');
      return;
    }
    if (!email.trim() || !password.trim()) {
      setLocalError('Please enter your email and password.');
      return;
    }
    if (authTab === 'signup' && password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    await onEmailAuth({
      email: email.trim().toLowerCase(),
      password,
      mode: authTab,
      pdpaConsent: pdpaChecked,
    });
  };

  const handleGoogleClick = async () => {
    setLocalError(null);
    if (!pdpaChecked) {
      setLocalError('Please accept the PDPA 2010 Privacy Policy to continue.');
      return;
    }
    await onGoogleSignIn(pdpaChecked);
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    await onPasswordReset(resetEmail.trim().toLowerCase());
    setInfoModal(null);
    setResetEmail('');
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-gutter-md md:p-gutter-xl glass-mesh-auth">
      {/* Top Bar */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-gutter-md">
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
              Personal Money Tracker • Malaysia
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle dark and light mode"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low transition-colors duration-120"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
      </header>

      {/* Centered Sign In Card */}
      <main className="max-w-md w-full mx-auto my-auto py-gutter-xl">
        <div className="rounded-xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 backdrop-blur-2xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg md:p-gutter-xl shadow-xl flex flex-col gap-gutter-lg">
          <div className="text-center flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              {authTab === 'signin' ? 'Sign in to Duitku' : 'Create your Duitku account'}
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Track MYR accounts, budgets, and LHDN YA 2026 tax reliefs securely.
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-gutter-xs rounded-full bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 p-gutter-xs">
            <button
              type="button"
              onClick={() => {
                setAuthTab('signin');
                setLocalError(null);
              }}
              className={`py-gutter-xs rounded-full font-label text-label-lg transition-colors duration-120 ${
                authTab === 'signin'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('signup');
                setLocalError(null);
              }}
              className={`py-gutter-xs rounded-full font-label text-label-lg transition-colors duration-120 ${
                authTab === 'signup'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Google Sign-In */}
          <button
            type="button"
            disabled={isSigningIn}
            onClick={() => void handleGoogleClick()}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-highest transition-colors duration-120 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              passkey
            </span>
            <span className="font-label text-label-lg">
              {isSigningIn ? 'Connecting to Google...' : 'Continue with Google'}
            </span>
          </button>

          <div className="flex items-center gap-gutter-md">
            <div className="flex-1 h-px bg-light-outline-variant/50 dark:bg-dark-outline-variant/50" />
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              or continue with email
            </span>
            <div className="flex-1 h-px bg-light-outline-variant/50 dark:bg-dark-outline-variant/50" />
          </div>

          {(localError || authError) && (
            <div
              role="alert"
              className="rounded-md bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-gutter-md py-gutter-sm font-body text-body-sm"
            >
              {localError || authError}
            </div>
          )}

          {authNotice && (
            <div
              role="status"
              className="rounded-md bg-light-success-container dark:bg-dark-success-container text-light-on-success-container dark:text-dark-on-success-container px-gutter-md py-gutter-sm font-body text-body-sm"
            >
              {authNotice}
            </div>
          )}

          <form className="flex flex-col gap-gutter-md" onSubmit={(e) => void handleFormSubmit(e)}>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                Email address
              </span>
              <input
                id="auth-email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface dark:text-dark-on-surface">
                  Password
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setInfoModal('reset');
                  }}
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high/80 border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 outline-none"
              />
            </label>

            {/* PDPA Consent */}
            <label className="flex items-start gap-gutter-sm cursor-pointer">
              <input
                type="checkbox"
                checked={pdpaChecked}
                onChange={(e) => setPdpaChecked(e.target.checked)}
                className="mt-1 rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                I agree to the Terms of Service and PDPA 2010 Privacy Policy (data stored in
                Singapore, asia-southeast1).
              </span>
            </label>

            <button
              type="submit"
              disabled={isSigningIn}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm hover:bg-light-primary-container transition-colors duration-120 disabled:opacity-60"
            >
              <span className="font-label text-label-lg">
                {authTab === 'signin' ? 'Sign In to Duitku' : 'Create Duitku Account'}
              </span>
            </button>
          </form>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto flex items-center justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant pt-gutter-md">
        <span className="font-body text-body-sm">© 2026 Duitku Malaysia • PDPA 2010 Ready</span>
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={() => setInfoModal('privacy')}
            className="font-body text-body-sm hover:underline"
          >
            Privacy Policy (EN / BM)
          </button>
          <button
            type="button"
            onClick={() => setInfoModal('terms')}
            className="font-body text-body-sm hover:underline"
          >
            Terms
          </button>
        </div>
      </footer>

      {infoModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-gutter-md">
          <div className="max-w-md w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/50 p-gutter-lg shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {infoModal === 'privacy'
                  ? 'PDPA 2010 Privacy Policy'
                  : infoModal === 'terms'
                    ? 'Terms of Service'
                    : 'Reset Password'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {infoModal === 'reset' ? (
              <form onSubmit={(e) => void handleResetSubmit(e)} className="flex flex-col gap-gutter-md">
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Enter your account email address to receive a password reset link.
                </p>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-md bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-gutter-sm text-body-md"
                />
                <div className="flex justify-end gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setInfoModal(null)}
                    className="px-gutter-md py-gutter-xs rounded-full border border-light-outline-variant font-label text-label-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-gutter-lg py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-md"
                  >
                    Send Reset Link
                  </button>
                </div>
              </form>
            ) : (
              <>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {infoModal === 'privacy'
                    ? 'Duitku complies with the Personal Data Protection Act 2010 (PDPA) Malaysia. Financial records are strictly isolated per user account, never sold to third parties, and can be exported in JSON or permanently erased anytime from Settings.'
                    : 'Duitku is a personal money tracker designed for Malaysian Ringgit (MYR) budgeting and LHDN tax relief organization. AI insights are informational only and do not constitute regulated financial or tax advice.'}
                </p>
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="self-end px-gutter-lg py-gutter-xs rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md"
                >
                  Understood
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
