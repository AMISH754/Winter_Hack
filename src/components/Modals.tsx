import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import type { CurrentUser, PlatformUser, RoleId, ToastItem, ViewId } from '../types';

interface AuthModalProps {
  open: boolean;
  authMode: 'login' | 'register';
  authEmail: string;
  setAuthEmail: (email: string) => void;
  authRole: string;
  setAuthRole: (role: string) => void;
  authStep: number;
  setAuthStep: (step: number) => void;
  onClose: () => void;
  setCurrentUser: (user: CurrentUser) => void;
  navigateView: (view: ViewId, roleOverride?: RoleId | null) => void;
  addToast: (title: string, message: string, type?: ToastItem['type']) => void;
}

export const AuthModal = ({
  open,
  authMode,
  authEmail,
  setAuthEmail,
  authRole,
  setAuthRole,
  authStep,
  setAuthStep,
  onClose,
  setCurrentUser,
  navigateView,
  addToast,
}: AuthModalProps) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#FBFBE9] text-[#141716] rounded-xl max-w-md w-full p-6 ink-card relative">
        <button
          onClick={() => {
            onClose();
            setAuthStep(1);
          }}
          className="absolute top-4 right-4 p-1 rounded-lg hover:bg-black/10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A] mb-1">
          AMAZON COGNITO · JWT RBAC
        </div>
        <h2 className="font-display font-bold text-2xl uppercase mb-4">
          {authMode === 'register' ? 'Create Account' : 'Sign In'}
        </h2>

        {authStep === 1 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAuthStep(2);
            }}
            className="space-y-4 text-sm"
          >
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
              <label className="block text-xs font-bold mb-1">Select Account Role</label>
              <select
                value={authRole}
                onChange={(e) => setAuthRole(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-white border-2 border-[#141716] font-semibold"
              >
                <option>Donation Centre</option>
                <option>Shelter / NGO</option>
                <option>Volunteer</option>
              </select>
              <p className="text-[11px] text-[#141716]/65 mt-1">
                Note: Administrator role is provisioned server-side via IAM & Cognito Groups.
              </p>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider hover:bg-[#0A4D41]"
            >
              Continue to Email Verification
            </button>
          </form>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="p-3 rounded-lg bg-[#EFD9FF] border border-[#141716]">
              <div className="font-bold">Verification Code Sent (Demo Mode)</div>
              <div className="text-xs mt-1">
                Cognito verified JWT session for <strong>{authEmail || 'demo@blanketrun.in'}</strong> as{' '}
                <strong>{authRole}</strong>.
              </div>
            </div>
            <button
              onClick={() => {
                const roleMap: Record<string, RoleId> = {
                  'Donation Centre': 'centre',
                  'Shelter / NGO': 'shelter',
                  Volunteer: 'volunteer',
                };
                setCurrentUser({ name: authEmail || 'Verified User', role: authRole, verified: true });
                onClose();
                setAuthStep(1);
                navigateView('workspaces', roleMap[authRole] || 'centre');
                addToast('Cognito Session Active', `Signed in as ${authRole}.`, 'success');
              }}
              className="w-full py-3 rounded-xl bg-[#68D89B] text-[#141716] font-bold text-xs uppercase tracking-wider border-2 border-[#141716]"
            >
              Enter {authRole} Workspace
            </button>
          </div>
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
