import { Radio, Scissors, ShieldCheck, Snowflake } from 'lucide-react';
import type { CurrentUser, LiveMetrics, StepFunctionsStage, ViewId } from '../types';

interface NavbarProps {
  activeView: ViewId;
  navigateView: (view: ViewId) => void;
  tearEnabled: boolean;
  setTearEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  triggerPaperTear: (callback: () => void, color?: string, label?: string) => void;
  setAuthModalOpen: (open: boolean) => void;
  currentUser: CurrentUser;
  liveMetrics: LiveMetrics;
  selectedStage: StepFunctionsStage;
}

const DESKTOP_TABS: { id: ViewId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'workflow', label: 'Workflow & AWS' },
  { id: 'workspaces', label: 'Workspaces' },
  { id: 'concurrency', label: 'Concurrency Lab' },
  { id: 'analytics', label: 'Analytics' },
];

const MOBILE_TABS: { id: ViewId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'workflow', label: 'Workflow' },
  { id: 'workspaces', label: 'Workspaces' },
  { id: 'concurrency', label: 'Concurrency' },
  { id: 'analytics', label: 'Analytics' },
];

export const Navbar = ({
  activeView,
  navigateView,
  tearEnabled,
  setTearEnabled,
  triggerPaperTear,
  setAuthModalOpen,
  currentUser,
  liveMetrics,
  selectedStage,
}: NavbarProps) => {
  return (
    <header className="sticky top-0 z-50 bg-[#0E1110]/92 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand Wordmark */}
        <button
          onClick={() => navigateView('overview')}
          className="flex items-center gap-2.5 group focus:outline-none"
        >
          <div className="w-8 h-8 rounded-lg bg-[#68D89B] text-[#141716] flex items-center justify-center font-bold shadow-[0_2px_0_#0A4D41] group-hover:-rotate-6 transition-transform">
            <Snowflake className="w-5 h-5" />
          </div>
          <div className="text-left">
            <div className="font-display font-bold text-base sm:text-lg tracking-tight leading-none text-[#F5F6F2]">
              BLANKET <span className="text-[#EFD9FF]">RUN</span>
            </div>
            <div className="font-mono-kicker text-[9px] text-[#68D89B] uppercase hidden sm:block">
              AWS LOGISTICS OS
            </div>
          </div>
        </button>

        {/* Main Navigation Tabs */}
        <nav className="hidden lg:flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
          {DESKTOP_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => navigateView(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeView === tab.id
                  ? 'bg-[#FBFBE9] text-[#141716] shadow-sm'
                  : 'text-[#9BA6A1] hover:text-[#F5F6F2] hover:bg-white/5'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Right Controls: Tear FX Toggle + Role Switcher + Sign In */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTearEnabled((prev) => !prev)}
            title="Toggle Paper-Tearing Transition FX"
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono-kicker border transition-colors ${
              tearEnabled
                ? 'border-[#68D89B]/40 bg-[#68D89B]/10 text-[#68D89B]'
                : 'border-white/10 bg-white/5 text-[#9BA6A1]'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            TEAR: {tearEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            onClick={() => triggerPaperTear(() => {}, '#EFD9FF', 'tactile paper tear fx!')}
            className="hidden xl:flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#EFD9FF]/15 text-[#EFD9FF] border border-[#EFD9FF]/30 hover:bg-[#EFD9FF]/25 transition-colors"
          >
            Test Tear
          </button>

          <button
            onClick={() => setAuthModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#68D89B] text-[#141716] hover:bg-[#7CE3AB] transition-colors shadow-[0_2px_0_#0A4D41]"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{currentUser.role}</span>
            <span className="sm:hidden">Role</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav Strip */}
      <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5 no-scrollbar">
        {MOBILE_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => navigateView(tab.id)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
              activeView === tab.id ? 'bg-[#FBFBE9] text-[#141716]' : 'bg-white/5 text-[#9BA6A1]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Continuous Live Moving AWS Dispatch Ticker */}
      <div className="bg-[#0A4D41]/90 border-t border-white/10 py-1.5 overflow-hidden">
        <div className="ticker-track items-center gap-8 font-mono text-[11px] text-[#F5F6F2]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8 pr-8">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3 h-3 text-[#68D89B] animate-pulse" />
                <strong className="text-[#68D89B]">LIVE STOCK:</strong> {liveMetrics.totalStock} Winter Units Ready
              </span>
              <span className="text-white/30">•</span>
              <span>
                <strong className="text-[#EFD9FF]">STEP FUNCTIONS:</strong> Stage {String(selectedStage.step).padStart(2, '0')} ({selectedStage.name})
              </span>
              <span className="text-white/30">•</span>
              <span>
                <strong className="text-[#FFAD49]">ACTIVE QUEUE:</strong> {liveMetrics.activeRequests} Shelter Requests Pending/In-Flight
              </span>
              <span className="text-white/30">•</span>
              <span>
                <strong className="text-[#A8E4FF]">ATOMIC GUARD:</strong> DynamoDB TransactWriteItems — 0 Negative Stock
              </span>
              <span className="text-white/30">•</span>
              <span>
                <strong className="text-[#FFB5E8]">CLICK ANY CARD</strong> to pop open its 3D Dispatch Envelope!
              </span>
            </div>
          ))}
        </div>
      </div>
    </header>
  );
};
