import {
  ArrowDown,
  ArrowRight,
  Building2,
  Lock,
  Mail,
  MailOpen,
  MapPin,
  Pause,
  Play,
  Scissors,
  Truck,
  Zap,
} from 'lucide-react';
import { HERO_DYNAMIC_PHRASES, STEP_FUNCTIONS_STAGES } from '../data/seedData';
import type {
  AuditLog,
  EnvelopeCardData,
  LiveMetrics,
  PickupTask,
  RoleId,
  StepFunctionsStage,
  SupplyRequest,
  ViewId,
} from '../types';
import { TornEdge, WashiTape } from './TactileZine';
import {
  HeroSnowFall,
  MinecraftChristmasCap,
  MinecraftChristmasStick,
  TextSnowDrift,
} from './HeroSnow';

interface OverviewViewProps {
  bandRefs: React.MutableRefObject<(HTMLElement | null)[]>;
  currentBand: number;
  tearToBand: (bandIndex: number) => void;
  heroPhraseIdx: number;
  navigateView: (view: ViewId, roleOverride?: RoleId | null) => void;
  setEnvelopeCard: (card: EnvelopeCardData | null) => void;
  slidingDispatchCards: EnvelopeCardData[];
  liveMetrics: LiveMetrics;
  slidePaused: boolean;
  setSlidePaused: React.Dispatch<React.SetStateAction<boolean>>;
  pipelinePlaying: boolean;
  setPipelinePlaying: React.Dispatch<React.SetStateAction<boolean>>;
  selectedStage: StepFunctionsStage;
  setSelectedStage: (stage: StepFunctionsStage) => void;
  requests: SupplyRequest[];
  tasks: PickupTask[];
  auditLogs: AuditLog[];
}

export const OverviewView = ({
  bandRefs,
  currentBand,
  tearToBand,
  heroPhraseIdx,
  navigateView,
  setEnvelopeCard,
  slidingDispatchCards,
  liveMetrics,
  slidePaused,
  setSlidePaused,
  pipelinePlaying,
  setPipelinePlaying,
  selectedStage,
  setSelectedStage,
  requests,
  tasks,
  auditLogs,
}: OverviewViewProps) => {
  const currentHeroPhrase = HERO_DYNAMIC_PHRASES[heroPhraseIdx];

  return (
    <main className="relative">
      {/* Floating "Tear to Next Part" Stepper Button */}
      <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2">
        <button
          onClick={() => tearToBand(currentBand + 1)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FBFBE9] text-[#141716] font-bold text-xs sm:text-sm ink-card hover:-translate-y-0.5 active:translate-y-0 transition-transform"
        >
          <Scissors className="w-4 h-4 text-[#0A584A]" />
          <span>Tear to Next Part</span>
          <ArrowDown className="w-4 h-4" />
        </button>
      </div>

      {/* BAND 1: OBSIDIAN + EMERALD GLOW HERO */}
      <section
        ref={(el) => {
          bandRefs.current[0] = el;
        }}
        className="relative pt-12 pb-20 sm:pt-20 sm:pb-28 px-4 sm:px-6 paper-grain overflow-hidden"
        style={{ background: 'var(--bg-emerald-glow)' }}
      >
        {/* Ambient Drifting Minecraft Pixel Snow Particles (Hover to Disappear) */}
        <HeroSnowFall />

        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 font-mono-kicker text-[11px] text-[#68D89B] uppercase">
              <span className="w-2 h-2 rounded-full bg-[#68D89B] animate-pulse" />
              AWS-NATIVE LOGISTICS · REAL-TIME INVENTORY CONSISTENCY
            </div>

            <div className="relative pt-4">
              {/* Minecraft Pixel Christmas Cap perched cleanly on the 'W' without overlapping kicker */}
              <MinecraftChristmasCap className="absolute -top-3 -left-3 sm:-left-4 -rotate-12 z-40 !w-10 !h-9 sm:!w-11 sm:!h-10" />
              {/* Minecraft Pixel Christmas Candy-Cane Stick leaning next to DELIVERED. */}
              <MinecraftChristmasStick className="hidden sm:block absolute left-[350px] lg:left-[415px] bottom-2 rotate-12 z-40 !w-8 !h-12" />

              {/* Minecraft Pixel Snow Layers Accumulated Tightly Over "WARMTH" */}
              <TextSnowDrift className="-mb-0.5 pl-6 max-w-[230px] sm:max-w-[295px]" />
              <h1 className="font-display font-bold text-5xl sm:text-6xl lg:text-7xl uppercase leading-[0.95] tracking-tight relative">
                WARMTH DELIVERED.
                <br />
                <span className="inline-block min-h-[1.05em] overflow-hidden align-bottom relative">
                  <span
                    key={heroPhraseIdx}
                    className="hero-phrase-anim"
                    style={{ color: currentHeroPhrase.accent }}
                  >
                    {currentHeroPhrase.text}
                  </span>
                </span>
              </h1>
              <TextSnowDrift className="mt-0.5 max-w-[210px] sm:max-w-[260px] opacity-85" />
            </div>

            {/* Constantly Updating Handwritten Sub-Note */}
            <div className="min-h-[2rem]">
              <span
                key={`note-${heroPhraseIdx}`}
                className="font-hand text-2xl sm:text-3xl text-[#68D89B] hero-phrase-anim"
              >
                {currentHeroPhrase.note}
              </span>
            </div>

            <p className="text-[#9BA6A1] text-base sm:text-lg max-w-xl leading-relaxed">
              Replacing fragmented WhatsApp groups and spreadsheets with an atomic, AWS Step Functions-orchestrated winter donation network connecting donation centres, shelters, volunteers, and administrators.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => navigateView('workspaces', 'centre')}
                className="px-6 py-3.5 rounded-xl bg-[#68D89B] text-[#141716] font-bold text-sm flex items-center gap-2 hover:bg-[#7CE3AB] hover:-translate-y-0.5 transition-all shadow-[0_4px_0_#0A4D41] active:translate-y-0.5"
              >
                Enter Live Workspace
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigateView('concurrency')}
                className="px-6 py-3.5 rounded-xl bg-white/5 text-[#F5F6F2] border border-white/15 font-semibold text-sm flex items-center gap-2 hover:bg-white/10 hover:-translate-y-0.5 transition-all"
              >
                <Zap className="w-4 h-4 text-[#EFD9FF]" />
                Run Concurrency Test
              </button>
            </div>
          </div>

          {/* Framed Floating Polaroid Logistics Snapshot Card (Clickable -> Opens Envelope!) */}
          <div className="lg:col-span-5 relative flex justify-center">
            <div
              onClick={() => setEnvelopeCard(slidingDispatchCards[0])}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setEnvelopeCard(slidingDispatchCards[0])}
              className="float-polaroid cursor-pointer relative w-full max-w-md bg-[#FBFBE9] text-[#141716] p-4 pb-6 rounded-sm shadow-2xl hover:shadow-[0_25px_55px_rgba(104,216,155,0.22)] transition-shadow duration-300 group"
            >
              <WashiTape color="rgba(233, 207, 255, 0.85)" className="-mt-6 mb-3" />

              {/* Stylized Live Moving Route Map Graphic */}
              <div className="bg-[#0E1110] rounded-sm p-4 text-[#F5F6F2] relative overflow-hidden border border-[#141716]/20">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono-kicker text-[10px] text-[#68D89B] flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#68D89B] animate-ping" />
                    LIVE DISPATCH FEED
                  </span>
                  <span className="text-[10px] font-mono bg-[#68D89B]/20 text-[#68D89B] px-2 py-0.5 rounded">
                    STEP FN: ACTIVE
                  </span>
                </div>

                {/* Visual Route Nodes + Animated Moving Truck Track */}
                <div className="space-y-3 relative z-10">
                  <div className="flex items-center justify-between bg-white/5 p-2.5 rounded border border-white/10">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#68D89B]" />
                      <div>
                        <div className="text-xs font-bold">Helping Hands Hub</div>
                        <div className="text-[10px] text-[#9BA6A1]">{liveMetrics.totalStock} Units Available</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-[#68D89B]">VERIFIED</span>
                  </div>

                  {/* Animated Moving Delivery Route Strip */}
                  <div className="relative h-9 flex items-center px-2">
                    <svg viewBox="0 0 300 20" className="w-full h-5">
                      <line x1="8" y1="10" x2="292" y2="10" stroke="#EFD9FF" strokeWidth="2" className="route-dash-anim" />
                    </svg>
                    <div className="truck-beacon-slide absolute top-1/2 -translate-y-1/2 flex items-center gap-1 bg-[#68D89B] text-[#141716] px-2 py-0.5 rounded-full shadow-[0_0_16px_#68D89B] font-mono text-[9px] font-bold">
                      <Truck className="w-3 h-3" />
                      <span>PK-206</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between bg-[#EFD9FF]/15 p-2.5 rounded border border-[#EFD9FF]/30">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#EFD9FF]" />
                      <div>
                        <div className="text-xs font-bold text-[#EFD9FF]">Hope Foundation Shelter</div>
                        <div className="text-[10px] text-[#F5F6F2]/80">In Transit · 3.4 km · Atomic Lock</div>
                      </div>
                    </div>
                    <Lock className="w-3.5 h-3.5 text-[#EFD9FF]" />
                  </div>
                </div>
              </div>

              {/* Handwritten Polaroid Caption + Envelope Hint */}
              <div className="mt-4 flex items-center justify-between px-1">
                <span className="font-hand text-2xl text-[#141716] leading-none">
                  click card to open envelope ↗
                </span>
                <span className="font-mono-kicker text-[10px] text-[#0A584A] group-hover:translate-x-1 transition-transform">
                  OPEN MAIL
                </span>
              </div>

              {/* Overlapping Circular Mint Stamp Badge */}
              <div className="absolute -bottom-5 -right-4 w-20 h-20 rounded-full bg-[#68D89B] text-[#141716] border-2 border-[#141716] shadow-[0_3px_0_#141716] flex flex-col items-center justify-center transform rotate-12 group-hover:rotate-0 transition-transform">
                <span className="font-display font-bold text-lg leading-none">4 ROLES</span>
                <span className="font-mono-kicker text-[8px] font-bold mt-0.5">0 LOST</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 3: OBSIDIAN DARK LIVE NUMBERS STRIP + CONTINUOUS SLIDING ENVELOPE CARDS */}
      <section
        ref={(el) => {
          bandRefs.current[2] = el;
        }}
        className="bg-[#0E1110] py-16 sm:py-20 overflow-hidden"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="font-hand text-3xl sm:text-4xl text-[#68D89B] mb-2">
            the network, in real numbers ↓
          </div>
          <div className="font-hand text-xl text-[#68D89B]/80 mb-8">currently live</div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="font-display font-bold text-4xl sm:text-5xl text-[#F5F6F2]">
                {liveMetrics.totalStock}
              </div>
              <div className="font-mono-kicker text-[11px] text-[#9BA6A1] mt-2">
                AVAILABLE UNITS
              </div>
            </div>

            <div>
              <div className="font-display font-bold text-4xl sm:text-5xl text-[#F5F6F2]">
                {liveMetrics.activeRequests}
              </div>
              <div className="font-mono-kicker text-[11px] text-[#9BA6A1] mt-2">
                ACTIVE REQUESTS
              </div>
            </div>

            <div>
              <div className="font-display font-bold text-4xl sm:text-5xl text-[#EFD9FF]">
                {liveMetrics.verifiedVolunteers}
              </div>
              <div className="font-mono-kicker text-[11px] text-[#9BA6A1] mt-2">
                VERIFIED VOLUNTEERS
              </div>
            </div>

            <div>
              <div className="font-display font-bold text-4xl sm:text-5xl text-[#68D89B]">
                {liveMetrics.fulfillmentRate}%
              </div>
              <div className="font-mono-kicker text-[11px] text-[#9BA6A1] mt-2">
                FULFILLMENT RATE
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Moving / Sliding Dispatch Cards Stream */}
        <div className="mt-14 pt-10 border-t border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <div className="font-mono-kicker text-[10px] text-[#68D89B]">INTERACTIVE SLIDING DISPATCH DECK</div>
              <div className="font-hand text-2xl sm:text-3xl text-[#EFD9FF]">
                select any moving card to unseal its envelope ↓
              </div>
            </div>
            <button
              onClick={() => setSlidePaused((p) => !p)}
              className="px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-mono-kicker text-[#F5F6F2] flex items-center gap-2 transition-colors"
            >
              {slidePaused ? <Play className="w-3.5 h-3.5 text-[#68D89B]" /> : <Pause className="w-3.5 h-3.5 text-[#EFD9FF]" />}
              {slidePaused ? 'RESUME SLIDE' : 'PAUSE SLIDE'}
            </button>
          </div>

          <div className="relative overflow-hidden py-4">
            <div className={`sliding-cards-track gap-6 px-4 ${slidePaused ? 'paused' : ''}`}>
              {[...slidingDispatchCards, ...slidingDispatchCards].map((card, idx) => (
                <button
                  key={`${card.id}-${idx}`}
                  onClick={() => setEnvelopeCard(card)}
                  className="kinetic-card text-left w-72 sm:w-80 shrink-0 rounded-xl bg-[#FBFBE9] text-[#141716] p-5 ink-card relative group cursor-pointer"
                >
                  <WashiTape color={card.tagColor} className="-mt-7 mb-3 opacity-90" />
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono-kicker text-[9px] font-bold text-[#0A584A]">{card.kicker}</span>
                    <span
                      className="px-2 py-0.5 rounded font-mono text-[9px] font-bold text-[#141716]"
                      style={{ backgroundColor: card.tagColor }}
                    >
                      {card.badge}
                    </span>
                  </div>
                  <div className="font-display font-bold text-xl uppercase leading-tight">{card.title}</div>
                  <div className="font-hand text-xl text-[#0A584A] mt-0.5">{card.subtitle}</div>
                  <p className="text-xs text-[#141716]/75 mt-2 line-clamp-2">{card.description}</p>
                  <div className="mt-4 pt-3 border-t border-dashed border-[#141716]/25 flex items-center justify-between text-[11px] font-bold text-[#0A584A]">
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" /> Open Envelope
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BAND 4: TORN CREAM RIBBON + DEEP EMERALD STEP FUNCTIONS ENGINE */}
      <div
        ref={(el) => {
          bandRefs.current[3] = el;
        }}
      >
        <TornEdge color="#FBFBE9" />
        <div className="bg-[#FBFBE9] text-[#141716] py-5 px-4 text-center paper-grain">
          <span className="font-hand text-2xl sm:text-3xl text-[#141716]/85">
            (we tore this bit out to show the engine)
          </span>
        </div>
        <TornEdge color="#0A4D41" className="bg-[#FBFBE9]" />

        <section className="bg-[#0A4D41] text-[#F5F6F2] py-16 sm:py-20 px-4 sm:px-6 paper-grain">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <div className="font-mono-kicker text-xs text-[#68D89B] uppercase mb-2">
                  AWS STEP FUNCTIONS STATE MACHINE
                </div>
                <h2 className="font-display font-bold text-4xl sm:text-5xl uppercase">
                  10-STAGE <span className="text-[#EFD9FF]">FULFILLMENT ENGINE</span>
                </h2>
              </div>

              <button
                onClick={() => setPipelinePlaying((p) => !p)}
                className="px-4 py-2 rounded-xl bg-[#0E1110]/60 border border-[#68D89B]/40 text-xs font-mono-kicker text-[#68D89B] flex items-center gap-2 hover:bg-[#0E1110] transition-colors"
              >
                {pipelinePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {pipelinePlaying ? 'AUTO-PULSE: RUNNING' : 'AUTO-PULSE: PAUSED'}
              </button>
            </div>

            {/* Interactive 10-Stage Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
              {STEP_FUNCTIONS_STAGES.map((st) => {
                const isSelected = selectedStage.step === st.step;
                return (
                  <button
                    key={st.step}
                    onClick={() => {
                      setPipelinePlaying(false);
                      setSelectedStage(st);
                    }}
                    className={`text-left p-3.5 rounded-xl border transition-all duration-300 ${isSelected
                      ? 'bg-[#FBFBE9] text-[#141716] border-[#141716] shadow-[0_6px_0_#141716] -translate-y-1.5 scale-[1.03]'
                      : 'bg-[#0E1110]/40 text-[#F5F6F2] border-white/15 hover:bg-[#0E1110]/70 hover:-translate-y-0.5'
                      }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`font-mono-kicker text-[10px] ${isSelected ? 'text-[#0A584A] font-bold' : 'text-[#68D89B]'
                          }`}
                      >
                        STAGE {String(st.step).padStart(2, '0')}
                      </span>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-[#0A584A] animate-ping" />}
                    </div>
                    <div className="font-bold text-xs sm:text-sm leading-snug">{st.name}</div>
                  </button>
                );
              })}
            </div>

            {/* Selected Stage Inspector */}
            <div className="bg-[#0E1110] border border-white/15 rounded-xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <div className="font-mono-kicker text-[10px] text-[#68D89B] mb-1">AWS SERVICE</div>
                <div className="font-display font-bold text-lg text-[#EFD9FF]">{selectedStage.aws}</div>
              </div>
              <div>
                <div className="font-mono-kicker text-[10px] text-[#68D89B] mb-1">DATA INVARIANT ENFORCED</div>
                <div className="text-sm text-[#F5F6F2]">{selectedStage.invariant}</div>
              </div>
              <div>
                <div className="font-mono-kicker text-[10px] text-[#68D89B] mb-1">RETRY & COMPENSATION</div>
                <div className="text-sm text-[#9BA6A1]">{selectedStage.recovery}</div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* BAND 5: TORN SOFT LILAC PAPER SHEET + 4 STICKY-NOTE ROLE PORTALS */}
      <div
        ref={(el) => {
          bandRefs.current[4] = el;
        }}
      >
        <TornEdge color="#EFD9FF" className="bg-[#0A4D41]" />
        <section className="bg-[#EFD9FF] text-[#141716] py-16 sm:py-24 px-4 sm:px-6 paper-grain">
          <div className="max-w-6xl mx-auto">
            <div className="font-mono-kicker text-xs font-bold text-[#0A584A] uppercase mb-2">
              FOUR PURPOSE-BUILT PORTALS
            </div>
            <h2 className="font-display font-bold text-4xl sm:text-5xl uppercase mb-3">
              CHOOSE YOUR <span className="text-[#0A584A]">COMMAND CENTER</span>
            </h2>
            <p className="text-sm sm:text-base text-[#141716]/80 mb-12 max-w-2xl">
              Each role has dedicated Cognito-enforced views and atomic backend operations. Click any card to tear directly into its live workspace.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                {
                  role: 'centre' as RoleId,
                  title: 'DONATION CENTRE',
                  subtitle: 'manage winter stock',
                  bg: '#68D89B',
                  ledge: '#4AB57B',
                  tape: 'rgba(251, 251, 233, 0.85)',
                  envelopeBg: '#D4F5E2',
                  pocketBg: '#B7EBCB',
                  badge: 'HUB OPS',
                  desc: 'Add donated inventory, inspect explainable match scores, and atomically reserve stock.',
                  stats: [
                    { label: 'AVAILABLE', value: `${liveMetrics.totalStock}` },
                    { label: 'RESERVED', value: `${liveMetrics.totalReserved}` },
                    { label: 'HUBS', value: '2 LIVE' },
                  ],
                },
                {
                  role: 'shelter' as RoleId,
                  title: 'SHELTER / NGO',
                  subtitle: 'request urgent warmth',
                  bg: '#FFAD49',
                  ledge: '#DC8724',
                  tape: 'rgba(251, 251, 233, 0.85)',
                  envelopeBg: '#FDE4C4',
                  pocketBg: '#F7D0A0',
                  badge: 'RELIEF',
                  desc: 'Submit prioritized supply requests, track live deliveries, and confirm final receipt.',
                  stats: [
                    { label: 'REQUESTS', value: `${requests.length}` },
                    { label: 'ACTIVE', value: `${liveMetrics.activeRequests}` },
                    { label: 'PRIORITY', value: 'CRIT' },
                  ],
                },
                {
                  role: 'volunteer' as RoleId,
                  title: 'VOLUNTEER',
                  subtitle: 'claim & deliver routes',
                  bg: '#FFB5E8',
                  ledge: '#DF8BC6',
                  tape: 'rgba(251, 251, 233, 0.85)',
                  envelopeBg: '#FCE0F3',
                  pocketBg: '#F7C6E8',
                  badge: 'LAST MILE',
                  desc: 'Filter nearby pickups by distance, lock tasks atomically, and upload delivery proof.',
                  stats: [
                    { label: 'TASKS', value: `${tasks.length}` },
                    { label: 'DRIVERS', value: `${liveMetrics.verifiedVolunteers}` },
                    { label: 'LOCK', value: 'ATOMIC' },
                  ],
                },
                {
                  role: 'admin' as RoleId,
                  title: 'ADMINISTRATOR',
                  subtitle: 'audit the full network',
                  bg: '#A8E4FF',
                  ledge: '#75BDE0',
                  tape: 'rgba(251, 251, 233, 0.85)',
                  envelopeBg: '#D7F1FC',
                  pocketBg: '#B8E4F8',
                  badge: 'RBAC',
                  desc: 'Monitor platform KPIs, suspend accounts, resolve disputes, and inspect audit logs.',
                  stats: [
                    { label: 'USERS', value: `${liveMetrics.verifiedVolunteers + 4}` },
                    { label: 'AUDITS', value: `${auditLogs.length}` },
                    { label: 'RATE', value: `${liveMetrics.fulfillmentRate}%` },
                  ],
                },
              ].map((card, cardIdx) => {
                const openRoleEnvelope = () =>
                  setEnvelopeCard({
                    kicker: 'COGNITO ROLE PORTAL BRIEF',
                    title: card.title,
                    subtitle: card.subtitle,
                    badge: card.badge,
                    tape: card.bg,
                    letterBg: '#FBFBE9',
                    envelopeBg: card.envelopeBg,
                    pocketBg: card.pocketBg,
                    description: card.desc,
                    stats: card.stats,
                    actionLabel: `Tear Into ${card.title} Portal`,
                    targetView: 'workspaces',
                    targetRole: card.role,
                  });

                return (
                  <div
                    key={card.role}
                    onClick={openRoleEnvelope}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') openRoleEnvelope();
                    }}
                    className="kinetic-card cursor-pointer p-5 flex flex-col justify-between group"
                    style={{
                      backgroundColor: card.bg,
                      borderBottom: `6px solid ${card.ledge}`,
                      boxShadow: '0 10px 25px rgba(0,0,0,0.08)',
                      animation: `roleCardFloat ${4.6 + cardIdx * 0.55}s ease-in-out infinite`,
                    }}
                  >
                    <div>
                      <WashiTape color={card.tape} className="-mt-7 mb-3" />
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono-kicker text-[10px] font-bold text-[#141716]/70">
                          PORTAL ACCESS
                        </span>
                        <Mail className="w-3.5 h-3.5 text-[#141716]/60 group-hover:scale-125 transition-transform" />
                      </div>
                      <h3 className="font-display font-bold text-2xl uppercase leading-tight text-[#141716]">
                        {card.title}
                      </h3>
                      <div className="font-hand text-2xl italic text-[#141716]/90 mt-1">
                        {card.subtitle}
                      </div>

                      <div className="border-t-2 border-dashed border-[#141716]/30 my-4" />

                      <p className="text-xs sm:text-sm text-[#141716]/85 leading-relaxed mb-6">
                        {card.desc}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="flex-1 py-2.5 px-3 bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 group-hover:bg-[#0A4D41] transition-colors">
                        <MailOpen className="w-3.5 h-3.5 text-[#68D89B]" /> Open Envelope
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        <TornEdge color="#EFD9FF" flip />
      </div>
    </main>
  );
};
