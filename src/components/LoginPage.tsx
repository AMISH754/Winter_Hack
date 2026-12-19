import { useState } from 'react';
import { ArrowRight, KeyRound, Lock, ShieldCheck, Snowflake } from 'lucide-react';
import { apiRequest, setStoredToken } from '../lib/apiClient';
import type { CurrentUser, RoleId, ToastItem } from '../types';
import { WashiTape } from './TactileZine';

interface LoginPageProps {
  onAuthenticated: (user: CurrentUser) => void;
  addToast: (title: string, message: string, type?: ToastItem['type']) => void;
}

const ROLE_LABEL: Record<RoleId, string> = {
  centre: 'Donation Centre',
  shelter: 'Shelter / NGO',
  volunteer: 'Volunteer',
  admin: 'Administrator',
};

const ROLE_OPTION_MAP: Record<string, Exclude<RoleId, 'admin'>> = {
  'Donation Centre': 'centre',
  'Shelter / NGO': 'shelter',
  Volunteer: 'volunteer',
};

export const LoginPage = ({ onAuthenticated, addToast }: LoginPageProps) => {
  const [mode, setMode] = useState<'login' | 'register' | 'verify' | 'reset-request' | 'reset-confirm'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [roleOption, setRoleOption] = useState('Donation Centre');
  const [location, setLocation] = useState('Ranchi');
  const [code, setCode] = useState('');
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{
        token: string;
        user: { id: string; name: string; email: string; role: RoleId; orgId: string; verified: boolean };
      }>('POST', '/auth/login', { email, password });
      if (!res.payload.ok || !res.payload.data) {
        setErrorMsg(res.payload.error || 'Invalid email or password.');
        return;
      }
      setStoredToken(res.payload.data.token);
      const u = res.payload.data.user;
      const currentUser: CurrentUser = {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        roleLabel: ROLE_LABEL[u.role],
        orgId: u.orgId,
        verified: u.verified,
      };
      addToast('Welcome Back', `Signed in as ${u.name} (${ROLE_LABEL[u.role]}).`, 'success');
      onAuthenticated(currentUser);
    } catch {
      setErrorMsg('Cannot reach the Blanket Run server. Please ensure the backend service is running.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{ devVerificationCode?: string }>('POST', '/auth/register', {
        email,
        password,
        name: name.trim(),
        role: ROLE_OPTION_MAP[roleOption] || 'volunteer',
        location: location.trim() || 'Ranchi',
      });
      if (!res.payload.ok) {
        setErrorMsg(res.payload.error || 'Registration failed.');
        return;
      }
      setDevCodeHint(res.payload.data?.devVerificationCode || null);
      setMode('verify');
      addToast('Account Created', 'Verify your email to activate your account.', 'success');
    } catch {
      setErrorMsg('Cannot reach the Blanket Run server.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest('POST', '/auth/verify-email', { email, code });
      if (!res.payload.ok) {
        setErrorMsg(res.payload.error || 'Invalid verification code.');
        return;
      }
      setCode('');
      setDevCodeHint(null);
      setMode('login');
      addToast('Email Verified', 'Your account is active. Please sign in.', 'success');
    } catch {
      setErrorMsg('Unable to verify email.');
    } finally {
      setBusy(false);
    }
  };

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{ devResetCode?: string }>('POST', '/auth/password-reset/request', { email });
      if (!res.payload.ok) {
        setErrorMsg(res.payload.error || 'Unable to request password reset.');
        return;
      }
      setDevCodeHint(res.payload.data?.devResetCode || null);
      setMode('reset-confirm');
      addToast('Reset Code Issued', 'Enter the verification code and a new password.', 'success');
    } catch {
      setErrorMsg('Unable to request password reset.');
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
        email,
        code,
        newPassword: password,
      });
      if (!res.payload.ok) {
        setErrorMsg(res.payload.error || 'Password reset failed.');
        return;
      }
      setCode('');
      setPassword('');
      setDevCodeHint(null);
      setMode('login');
      addToast('Password Reset', 'Your password has been updated. Please sign in.', 'success');
    } catch {
      setErrorMsg('Unable to reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-110px)] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-20 -right-10 w-80 h-80 rounded-full bg-[#0E5C4E]/40 blur-[100px]" />
      <div className="pointer-events-none absolute bottom-0 left-10 w-80 h-80 rounded-full bg-[#EFD9FF]/15 blur-[110px]" />

      <div className="relative z-10 w-full max-w-md bg-[#FBFBE9] text-[#141716] rounded-2xl p-6 sm:p-8 ink-card paper-grain">
        <WashiTape color="rgba(104, 216, 155, 0.85)" className="-mt-10 mb-4" />

        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-8 h-8 rounded-lg bg-[#68D89B] text-[#141716] border border-[#141716] flex items-center justify-center">
            <Snowflake className="w-4 h-4" />
          </div>
          <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A] uppercase">
            BLANKET RUN ACCOUNT
          </div>
        </div>

        <h1 className="font-display font-bold text-3xl uppercase mb-1">
          {mode === 'login'
            ? 'Sign In'
            : mode === 'register'
              ? 'Create Account'
              : mode === 'verify'
                ? 'Verify Email'
                : 'Reset Password'}
        </h1>
        <p className="text-xs text-[#141716]/70 mb-5">
          Your role and workspace are assigned automatically after authentication.
        </p>

        {(mode === 'login' || mode === 'register') && (
          <div className="grid grid-cols-2 gap-1.5 bg-[#141716]/10 p-1 rounded-xl mb-5 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`py-2 rounded-lg transition-colors ${
                mode === 'login' ? 'bg-[#141716] text-[#FBFBE9]' : 'text-[#141716]/75 hover:bg-white/60'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`py-2 rounded-lg transition-colors ${
                mode === 'register' ? 'bg-[#141716] text-[#FBFBE9]' : 'text-[#141716]/75 hover:bg-white/60'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-[#FFB5E8] border border-[#141716] text-xs font-semibold">
            {errorMsg}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-bold mb-1">Email Address</label>
              <input
                type="email"
                required
                placeholder="you@organization.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider hover:bg-[#0A4D41] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-[#68D89B]" />
              {busy ? 'Signing In...' : 'Sign In to My Dashboard'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('reset-request');
                  setErrorMsg(null);
                }}
                className="text-xs font-semibold underline text-[#0A584A]"
              >
                Forgot password?
              </button>
            </div>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3.5 text-sm">
            <div>
              <label className="block text-xs font-bold mb-1">Organization or Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g., Warmth Hub Ranchi"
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
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Password (8+ chars, uppercase, lowercase, number)</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Account Type</label>
                <select
                  value={roleOption}
                  onChange={(e) => setRoleOption(e.target.value)}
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
            <div className="flex items-start gap-2 text-[11px] text-[#141716]/70 bg-white/70 p-2.5 rounded-lg border border-[#141716]/15">
              <ShieldCheck className="w-4 h-4 text-[#0A584A] shrink-0 mt-0.5" />
              <span>Administrator accounts cannot self-register and are provisioned securely by platform operators.</span>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider hover:bg-[#0A4D41] disabled:opacity-50"
            >
              {busy ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        {mode === 'verify' && (
          <form onSubmit={handleVerify} className="space-y-4 text-sm">
            <div className="p-3 rounded-lg bg-[#EFD9FF] border border-[#141716] text-xs">
              Enter the 6-digit verification code for <strong>{email}</strong>.
              {devCodeHint && (
                <div className="mt-1">
                  Local verification code: <strong className="font-mono">{devCodeHint}</strong>
                </div>
              )}
            </div>
            <input
              type="text"
              required
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716] font-mono text-center tracking-widest text-base"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#68D89B] text-[#141716] font-bold text-xs uppercase border-2 border-[#141716] disabled:opacity-50"
            >
              {busy ? 'Verifying...' : 'Verify Email & Continue'}
            </button>
          </form>
        )}

        {mode === 'reset-request' && (
          <form onSubmit={handleResetRequest} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-bold mb-1">Registered Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716]"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#68D89B]" />
              {busy ? 'Requesting...' : 'Send Reset Code'}
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-xs font-semibold underline"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {mode === 'reset-confirm' && (
          <form onSubmit={handleResetConfirm} className="space-y-4 text-sm">
            {devCodeHint && (
              <div className="p-3 rounded-lg bg-[#EFD9FF] border border-[#141716] text-xs">
                Local reset code: <strong className="font-mono">{devCodeHint}</strong>
              </div>
            )}
            <div>
              <label className="block text-xs font-bold mb-1">Verification Code</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716] font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">New Password</label>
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
              className="w-full py-3 rounded-xl bg-[#68D89B] text-[#141716] font-bold text-xs uppercase border-2 border-[#141716] disabled:opacity-50"
            >
              {busy ? 'Updating...' : 'Save New Password'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
};
