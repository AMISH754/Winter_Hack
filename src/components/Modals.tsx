import { useState } from 'react';
import { AlertTriangle, CheckCircle2, LogOut, X } from 'lucide-react';
import { apiRequest, setStoredToken } from '../lib/apiClient';
import type { CurrentUser, PlatformUser, RoleId, ToastItem, ViewId } from '../types';

interface AuthModalProps {
  open: boolean;
  authMode: 'login' | 'register';
  setAuthMode: (mode: 'login' | 'register') => void;
  authEmail: string;
  setAuthEmail: (email: string) => void;
  authRole: string;
  setAuthRole: (role: string) => void;
  authStep: number;
  setAuthStep: (step: number) => void;
  onClose: () => void;
  currentUser: CurrentUser;
  setCurrentUser: (user: CurrentUser) => void;
  navigateView: (view: ViewId, roleOverride?: RoleId | null) => void;
  addToast: (title: string, message: string, type?: ToastItem['type']) => void;
  onLogout: () => void;
}

const ROLE_TO_API: Record<string, Exclude<RoleId, 'admin'>> = {
  'Donation Centre': 'centre',
  'Shelter / NGO': 'shelter',
  Volunteer: 'volunteer',
};

const API_ROLE_LABEL: Record<RoleId, string> = {
  centre: 'Donation Centre',
  shelter: 'Shelter / NGO',
  volunteer: 'Volunteer',
  admin: 'Administrator',
};

export const AuthModal = ({
  open,
  authMode,
  setAuthMode,
  authEmail,
  setAuthEmail,
  authRole,
  setAuthRole,
  authStep,
  setAuthStep,
  onClose,
  currentUser,
  setCurrentUser,
  navigateView,
  addToast,
  onLogout,
}: AuthModalProps) => {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('Ranchi');
  const [password, setPassword] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [devHintCode, setDevHintCode] = useState<string | null>(null);
  const [resetMode, setResetMode] = useState<'none' | 'request' | 'confirm'>('none');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const resetLocalState = () => {
    setAuthStep(1);
    setResetMode('none');
    setVerifyCode('');
    setDevHintCode(null);
    setErrorMsg(null);
    setPassword('');
  };

  const handleClose = () => {
    resetLocalState();
    onClose();
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{ devVerificationCode?: string }>('POST', '/auth/register', {
        email: authEmail,
        password,
        name: name.trim() || authEmail.split('@')[0],
        role: ROLE_TO_API[authRole] || 'volunteer',
        location: location.trim() || 'Ranchi',
      });
      if (!res.payload.ok) {
        setErrorMsg(res.payload.error || 'Registration failed.');
        return;
      }
      setDevHintCode(res.payload.data?.devVerificationCode || null);
      setAuthStep(2);
      addToast('Account Created', 'Check your verification code to activate your account.', 'success');
    } catch {
      setErrorMsg('Local API server unreachable. Start backend server or use demo mode.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest('POST', '/auth/verify-email', { email: authEmail, code: verifyCode });
      if (!res.payload.ok) {
        setErrorMsg(res.payload.error || 'Invalid verification code.');
        return;
      }
      addToast('Email Verified', 'You can now sign in with your email and password.', 'success');
      setAuthMode('login');
      setAuthStep(1);
      setVerifyCode('');
      setDevHintCode(null);
    } catch {
      setErrorMsg('Unable to reach auth server.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{
        token: string;
        user: { name: string; role: RoleId; verified: boolean; email: string };
      }>('POST', '/auth/login', { email: authEmail, password });
      if (!res.payload.ok || !res.payload.data) {
        setErrorMsg(res.payload.error || 'Invalid credentials.');
        return;
      }
      setStoredToken(res.payload.data.token);
      const u = res.payload.data.user;
      setCurrentUser({ name: u.name, role: API_ROLE_LABEL[u.role] || u.role, verified: u.verified });
      addToast('Session Active', `Signed in as ${u.name} (${API_ROLE_LABEL[u.role]}).`, 'success');
      handleClose();
      navigateView('workspaces', u.role);
    } catch {
      setErrorMsg('Local API server unreachable (http://127.0.0.1:3000).');
    } finally {
      setBusy(false);
    }
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{ devResetCode?: string }>('POST', '/auth/password-reset/request', {
        email: authEmail,
      });
      if (!res.payload.ok) {
        setErrorMsg(res.payload.error || 'Could not request reset.');
        return;
      }
      setDevHintCode(res.payload.data?.devResetCode || null);
      setResetMode('confirm');
      addToast('Reset Code Sent', 'Enter the code and your new password.', 'success');
    } catch {
      setErrorMsg('Unable to reach auth server.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest('POST', '/auth/password-reset/confirm', {
        email: authEmail,
        code: verifyCode,
        newPassword: password,
      });
      if (!res.payload.ok) {
        setErrorMsg(res.payload.error || 'Password reset failed.');
        return;
      }
      addToast('Password Updated', 'Prior sessions were revoked. Please sign in again.', 'success');
      resetLocalState();
      setAuthMode('login');
    } catch {
      setErrorMsg('Unable to reach auth server.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#FBFBE9] text-[#141716] rounded-xl max-w-md w-full p-6 ink-card relative max-h-[92vh] overflow-y-auto">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-1 rounded-lg hover:bg-black/10"
          aria-label="Close authentication modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A] mb-1">
          AMAZON COGNITO · JWT RBAC
        </div>
        <h2 className="font-display font-bold text-2xl uppercase mb-3">
          {resetMode !== 'none'
            ? 'Reset Password'
            : authMode === 'register'
              ? 'Create Account'
              : 'Sign In'}
        </h2>

        {resetMode === 'none' && (
          <div className="grid grid-cols-2 gap-1.5 bg-[#141716]/10 p-1 rounded-lg mb-4 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                resetLocalState();
              }}
              className={`py-1.5 rounded-md transition-colors ${
                authMode === 'register' ? 'bg-[#141716] text-[#FBFBE9]' : 'text-[#141716]/75 hover:bg-white/60'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                resetLocalState();
              }}
              className={`py-1.5 rounded-md transition-colors ${
                authMode === 'login' ? 'bg-[#141716] text-[#FBFBE9]' : 'text-[#141716]/75 hover:bg-white/60'
              }`}
            >
              Sign In
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-3 p-2.5 rounded-lg bg-[#FFB5E8] border border-[#141716] text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {resetMode === 'request' && (
          <form onSubmit={handleResetRequest} className="space-y-3.5 text-sm">
            <div>
              <label className="block text-xs font-bold mb-1">Registered Email</label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider disabled:opacity-50"
            >
              {busy ? 'Sending...' : 'Send Reset Code'}
            </button>
            <button
              type="button"
              onClick={() => setResetMode('none')}
              className="w-full text-xs font-semibold underline"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {resetMode === 'confirm' && (
          <form onSubmit={handleResetConfirm} className="space-y-3.5 text-sm">
            {devHintCode && (
              <div className="p-2.5 rounded-lg bg-[#EFD9FF] border border-[#141716] text-xs">
                Local Dev Reset Code: <strong className="font-mono">{devHintCode}</strong>
              </div>
            )}
            <div>
              <label className="block text-xs font-bold mb-1">Verification Code</label>
              <input
                type="text"
                required
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716] font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">New Password (8+ chars, Aa1)</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-[#68D89B] text-[#141716] font-bold text-xs uppercase border-2 border-[#141716] disabled:opacity-50"
            >
              {busy ? 'Updating...' : 'Confirm Password Reset'}
            </button>
          </form>
        )}

        {resetMode === 'none' && authMode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3.5 text-sm">
            <div>
              <label className="block text-xs font-bold mb-1">Email Address</label>
              <input
                type="email"
                required
                placeholder="ops@helpinghands.org"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider hover:bg-[#0A4D41] disabled:opacity-50"
            >
              {busy ? 'Signing In...' : 'Sign In'}
            </button>
            <div className="flex items-center justify-between text-xs pt-1">
              <button type="button" onClick={() => setResetMode('request')} className="underline font-semibold">
                Forgot password?
              </button>
              {currentUser.verified && (
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    handleClose();
                  }}
                  className="inline-flex items-center gap-1 text-red-700 font-semibold"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              )}
            </div>
          </form>
        )}

        {resetMode === 'none' && authMode === 'register' && authStep === 1 && (
          <form onSubmit={handleRegister} className="space-y-3 text-sm">
            <div>
              <label className="block text-xs font-bold mb-1">Organization / Full Name</label>
              <input
                type="text"
                required
                placeholder="Warmth Hub Ranchi"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Email Address</label>
              <input
                type="email"
                required
                placeholder="ops@organization.org"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Password (8+ chars, upper, lower, number)</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold mb-1">Account Role</label>
                <select
                  value={authRole}
                  onChange={(e) => setAuthRole(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716] font-semibold"
                >
                  <option>Donation Centre</option>
                  <option>Shelter / NGO</option>
                  <option>Volunteer</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Location</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
                />
              </div>
            </div>
            <p className="text-[11px] text-[#141716]/65">
              Administrator accounts are provisioned server-side via IAM & Cognito Groups and cannot self-register.
            </p>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider hover:bg-[#0A4D41] disabled:opacity-50"
            >
              {busy ? 'Creating Account...' : 'Create Account & Verify Email'}
            </button>
          </form>
        )}

        {resetMode === 'none' && authMode === 'register' && authStep === 2 && (
          <form onSubmit={handleVerifyEmail} className="space-y-3.5 text-sm">
            <div className="p-3 rounded-lg bg-[#EFD9FF] border border-[#141716] text-xs">
              Enter the 6-digit verification code sent for <strong>{authEmail}</strong>.
              {devHintCode && (
                <div className="mt-1">
                  Local Dev Code: <strong className="font-mono">{devHintCode}</strong>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Verification Code</label>
              <input
                type="text"
                required
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716] font-mono"
                placeholder="123456"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#68D89B] text-[#141716] font-bold text-xs uppercase tracking-wider border-2 border-[#141716] disabled:opacity-50"
            >
              {busy ? 'Verifying...' : 'Verify Email'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

interface SuspendConfirmModalProps {
  user: PlatformUser | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const SuspendConfirmModal = ({ user, onCancel, onConfirm }: SuspendConfirmModalProps) => {
  if (!user) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#FBFBE9] text-[#141716] rounded-xl max-w-sm w-full p-6 ink-card">
        <h3 className="font-display font-bold text-xl uppercase mb-2">Confirm Account Action</h3>
        <p className="text-sm text-[#141716]/80 mb-5">
          Are you sure you want to {user.status === 'Active' ? 'suspend' : 'reactivate'}{' '}
          <strong>{user.name}</strong>? This action will be recorded in the immutable audit log.
        </p>
        <div className="flex gap-2 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-[#141716] text-xs font-bold"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-[#141716] text-[#FBFBE9] text-xs font-bold"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};

interface ToastStackProps {
  toasts: ToastItem[];
}

export const ToastStack = ({ toasts }: ToastStackProps) => (
  <div className="fixed bottom-5 left-5 z-50 space-y-2 max-w-sm w-full pointer-events-none">
    {toasts.map((t) => (
      <div
        key={t.id}
        className={`pointer-events-auto p-3.5 rounded-xl border-2 border-[#141716] shadow-[0_4px_0_#141716] text-[#141716] flex items-start gap-2.5 ${
          t.type === 'error' ? 'bg-[#FFB5E8]' : t.type === 'warning' ? 'bg-[#FFAD49]' : 'bg-[#68D89B]'
        }`}
      >
        {t.type === 'error' ? (
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        )}
        <div>
          <div className="font-bold text-xs uppercase">{t.title}</div>
          <div className="text-xs opacity-90">{t.message}</div>
        </div>
      </div>
    ))}
  </div>
);
