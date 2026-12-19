import { LogIn, LogOut, Radio, Snowflake, User } from 'lucide-react';
import type { CurrentUser, LiveMetrics, ViewId } from '../types';

interface NavbarProps {
  activeView: ViewId;
  navigateView: (view: ViewId) => void;
  currentUser: CurrentUser | null;
  onLogout: () => void;
  liveMetrics: LiveMetrics;
}

export const Navbar = ({
  activeView,
  navigateView,
  currentUser,
  onLogout,
  liveMetrics,
}: NavbarProps) => {
  const navTabs: { id: ViewId; label: string }[] = currentUser
    ? [
        { id: 'overview', label: 'Overview' },
        { id: 'dashboard', label: 'My Dashboard' },
        { id: 'analytics', label: 'Impact' },
      ]
    : [{ id: 'overview', label: 'Overview' }];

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
              WINTER RELIEF NETWORK
            </div>
          </div>
        </button>

        {/* Role-Aware Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
          {navTabs.map((tab) => (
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

        {/* Right Controls: User Identity + Logout or Sign In */}
        <div className="flex items-center gap-2.5">
          {currentUser ? (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
                <div className="w-6 h-6 rounded-full bg-[#EFD9FF] text-[#141716] flex items-center justify-center">
                  <User className="w-3.5 h-3.5" />
                </div>
                <div className="text-left leading-tight">
                  <div className="text-xs font-bold text-[#F5F6F2] max-w-[160px] truncate">{currentUser.name}</div>
                  <div className="font-mono text-[9px] uppercase text-[#68D89B]">{currentUser.roleLabel}</div>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white/10 text-[#F5F6F2] border border-white/15 hover:bg-[#FFB5E8] hover:text-[#141716] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => navigateView('login')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[#68D89B] text-[#141716] hover:bg-[#7CE3AB] transition-colors shadow-[0_2px_0_#0A4D41]"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Mobile Nav Strip */}
      <div className="md:hidden flex items-center gap-1.5 overflow-x-auto px-4 pb-2.5 no-scrollbar">
        {navTabs.map((tab) => (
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

      {/* Live Community Relief Ticker (User-Facing Metrics Only) */}
      <div className="bg-[#0A4D41]/90 border-t border-white/10 py-1.5 overflow-hidden">
        <div className="ticker-track items-center gap-8 font-mono text-[11px] text-[#F5F6F2]">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8 pr-8">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3 h-3 text-[#68D89B] animate-pulse" />
                <strong className="text-[#68D89B]">AVAILABLE SUPPLIES:</strong> {liveMetrics.totalStock} Winter Units Ready
              </span>
              <span className="text-white/30">•</span>
              <span>
                <strong className="text-[#EFD9FF]">ACTIVE REQUESTS:</strong> {liveMetrics.activeRequests} Shelter Needs Open
              </span>
              <span className="text-white/30">•</span>
              <span>
                <strong className="text-[#FFAD49]">DELIVERED:</strong> {liveMetrics.totalDistributed} Essentials Distributed
              </span>
              <span className="text-white/30">•</span>
              <span>
                <strong className="text-[#A8E4FF]">VOLUNTEERS:</strong> {liveMetrics.verifiedVolunteers} Verified Drivers Active
              </span>
              <span className="text-white/30">•</span>
              <span>
                <strong className="text-[#FFB5E8]">FULFILLMENT RATE:</strong> {liveMetrics.fulfillmentRate}% Completed
              </span>
            </div>
          ))}
        </div>
      </div>
    </header>
  );
};
