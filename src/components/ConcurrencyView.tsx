import { Lock, Play, RotateCcw, ShieldAlert, ShieldCheck, Zap } from 'lucide-react';
import type { Race1State, Race2State } from '../types';
import { WashiTape } from './TactileZine';

interface ConcurrencyViewProps {
  race1State: Race1State;
  setRace1State: React.Dispatch<React.SetStateAction<Race1State>>;
  runRace1: () => void;
  race2State: Race2State;
  setRace2State: React.Dispatch<React.SetStateAction<Race2State>>;
  runRace2: () => void;
}

export const ConcurrencyView = ({
  race1State,
  setRace1State,
  runRace1,
  race2State,
  setRace2State,
  runRace2,
}: ConcurrencyViewProps) => (
  <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <div className="card-pop-in">
      <div className="font-mono-kicker text-xs text-[#68D89B] uppercase mb-2 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-[#68D89B] animate-pulse" />
        ATOMIC DATA INTEGRITY SIMULATOR
      </div>
      <h1 className="font-display font-bold text-4xl sm:text-5xl uppercase">
        CONCURRENCY <span className="text-[#EFD9FF]">STRESS LAB</span>
      </h1>
      <p className="text-[#9BA6A1] text-sm sm:text-base mt-2 max-w-2xl">
        Test Blanket Run's DynamoDB conditional writes and transactional invariants under simultaneous race conditions.
      </p>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Race Condition 1: Simultaneous Blanket Reservation */}
      <div
        className="card-pop-in kinetic-card bg-[#FBFBE9] text-[#141716] rounded-xl p-6 ink-card paper-grain space-y-5 relative"
        style={{ animationDelay: '90ms' }}
      >
        <WashiTape color="rgba(233, 207, 255, 0.85)" className="-mt-9 mb-2" />
        <div className="flex items-center justify-between">
          <span className="font-mono-kicker text-[10px] font-bold text-[#0A584A]">RACE CONDITION #01</span>
          <span
            className={`font-mono text-xs font-bold bg-[#141716] text-[#68D89B] px-2.5 py-0.5 rounded transition-transform ${
              race1State.done ? 'stamp-slam' : ''
            }`}
          >
            Avail: {race1State.stock} | Resv: {race1State.reserved}
          </span>
        </div>

        <h2 className="font-display font-bold text-2xl uppercase">Simultaneous Blanket Reservation</h2>
        <p className="text-xs sm:text-sm text-[#141716]/80">
          Hub has <strong>100 blankets</strong>. Shelter A requests <strong>60</strong> and Shelter B requests{' '}
          <strong>70</strong> at the exact same millisecond.
        </p>

        {/* Live 3-Step Pipeline Indicator */}
        <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
          {[
            { num: 1, label: '1. Lambda Burst' },
            { num: 2, label: '2. DDB Condition' },
            { num: 3, label: '3. Atomic Verdict' },
          ].map((s) => (
            <div
              key={s.num}
              className={`px-2 py-1.5 rounded border text-center font-bold transition-all duration-300 ${
                race1State.step >= s.num
                  ? 'bg-[#141716] text-[#68D89B] border-[#141716] scale-[1.02]'
                  : 'bg-white/60 text-[#141716]/50 border-[#141716]/20'
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        <div className="space-y-2.5 font-mono text-xs">
          <div
            className={`p-3 rounded-lg border-2 border-[#141716] transition-all duration-300 relative overflow-hidden ${
              race1State.done ? 'bg-[#68D89B]' : race1State.running ? 'bg-[#68D89B]/20' : 'bg-white'
            }`}
          >
            {race1State.running && (
              <div className="packet-zip absolute top-0 left-0 h-1 w-24 bg-[#0A584A]" />
            )}
            <div className="flex items-center justify-between font-bold mb-1">
              <span>Shelter A (Req: 60)</span>
              {race1State.done && (
                <span className="stamp-slam inline-flex items-center gap-1 text-[10px] bg-[#141716] text-[#68D89B] px-2 py-0.5 rounded">
                  <ShieldCheck className="w-3 h-3" /> COMMITTED
                </span>
              )}
            </div>
            <div>{race1State.logA}</div>
          </div>

          <div
            className={`p-3 rounded-lg border-2 border-[#141716] transition-all duration-300 relative overflow-hidden ${
              race1State.done ? 'bg-[#FFB5E8]' : race1State.running ? 'bg-[#FFB5E8]/25' : 'bg-white'
            }`}
          >
            {race1State.running && (
              <div className="packet-zip absolute top-0 left-0 h-1 w-24 bg-[#141716]" style={{ animationDelay: '150ms' }} />
            )}
            <div className="flex items-center justify-between font-bold mb-1">
              <span>Shelter B (Req: 70)</span>
              {race1State.done && (
                <span className="stamp-slam inline-flex items-center gap-1 text-[10px] bg-[#141716] text-[#FFB5E8] px-2 py-0.5 rounded">
                  <ShieldAlert className="w-3 h-3" /> 409 BLOCKED
                </span>
              )}
            </div>
            <div>{race1State.logB}</div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={runRace1}
            disabled={race1State.running}
            className="flex-1 py-2.5 rounded-lg bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider hover:bg-[#0A4D41] disabled:opacity-50 flex items-center justify-center gap-1.5 transition-colors"
          >
            <Play className={`w-3.5 h-3.5 text-[#68D89B] ${race1State.running ? 'animate-spin' : ''}`} />
            {race1State.running ? 'Evaluating Race...' : 'Simulate Simultaneous Requests'}
          </button>
          <button
            onClick={() =>
              setRace1State({ running: false, done: false, stock: 100, reserved: 0, logA: 'Idle', logB: 'Idle', step: 0 })
            }
            className="px-3.5 py-2.5 rounded-lg border-2 border-[#141716] bg-white hover:bg-gray-100 transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Race Condition 2: Simultaneous Volunteer Pickup Claim */}
      <div
        className="card-pop-in kinetic-card bg-[#EFD9FF] text-[#141716] rounded-xl p-6 ink-card space-y-5 relative"
        style={{ animationDelay: '180ms' }}
      >
        <WashiTape color="rgba(104, 216, 155, 0.85)" className="-mt-9 mb-2" />
        <div className="flex items-center justify-between">
          <span className="font-mono-kicker text-[10px] font-bold text-[#0A584A]">RACE CONDITION #02</span>
          <span
            className={`font-mono text-xs font-bold bg-[#141716] text-[#EFD9FF] px-2.5 py-0.5 rounded transition-transform ${
              race2State.done ? 'stamp-slam' : ''
            }`}
          >
            Owner: {race2State.owner || 'UNASSIGNED'}
          </span>
        </div>

        <h2 className="font-display font-bold text-2xl uppercase">Simultaneous Volunteer Claim</h2>
        <p className="text-xs sm:text-sm text-[#141716]/80">
          Volunteer Priya and Volunteer Rohan click <strong>Claim Task #PK-204</strong> simultaneously. Only one atomic lock may succeed.
        </p>

        {/* Live 3-Step Pipeline Indicator */}
        <div className="grid grid-cols-3 gap-2 text-[10px] font-mono">
          {[
            { num: 1, label: '1. Dual Click' },
            { num: 2, label: '2. Lock Check' },
            { num: 3, label: '3. Single Owner' },
          ].map((s) => (
            <div
              key={s.num}
              className={`px-2 py-1.5 rounded border text-center font-bold transition-all duration-300 ${
                race2State.step >= s.num
                  ? 'bg-[#141716] text-[#EFD9FF] border-[#141716] scale-[1.02]'
                  : 'bg-[#FBFBE9]/60 text-[#141716]/50 border-[#141716]/20'
              }`}
            >
              {s.label}
            </div>
          ))}
        </div>

        <div className="space-y-2.5 font-mono text-xs">
          <div
            className={`p-3 rounded-lg border-2 border-[#141716] transition-all duration-300 relative overflow-hidden ${
              race2State.done ? 'bg-[#68D89B]' : race2State.running ? 'bg-[#68D89B]/25' : 'bg-[#FBFBE9]'
            }`}
          >
            {race2State.running && (
              <div className="packet-zip absolute top-0 left-0 h-1 w-24 bg-[#0A584A]" />
            )}
            <div className="flex items-center justify-between font-bold mb-1">
              <span>Volunteer Priya</span>
              {race2State.done && (
                <span className="stamp-slam inline-flex items-center gap-1 text-[10px] bg-[#141716] text-[#68D89B] px-2 py-0.5 rounded">
                  <Lock className="w-3 h-3" /> LOCKED
                </span>
              )}
            </div>
            <div>{race2State.logPriya}</div>
          </div>

          <div
            className={`p-3 rounded-lg border-2 border-[#141716] transition-all duration-300 relative overflow-hidden ${
              race2State.done ? 'bg-[#FFAD49]' : race2State.running ? 'bg-[#FFAD49]/25' : 'bg-[#FBFBE9]'
            }`}
          >
            {race2State.running && (
              <div className="packet-zip absolute top-0 left-0 h-1 w-24 bg-[#141716]" style={{ animationDelay: '150ms' }} />
            )}
            <div className="flex items-center justify-between font-bold mb-1">
              <span>Volunteer Rohan</span>
              {race2State.done && (
                <span className="stamp-slam inline-flex items-center gap-1 text-[10px] bg-[#141716] text-[#FFAD49] px-2 py-0.5 rounded">
                  <ShieldAlert className="w-3 h-3" /> 409 CONFLICT
                </span>
              )}
            </div>
            <div>{race2State.logRohan}</div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={runRace2}
            disabled={race2State.running}
            className="flex-1 py-2.5 rounded-lg bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider hover:bg-[#0A4D41] disabled:opacity-50 flex items-center justify-center gap-1.5 transition-colors"
          >
            <Zap className={`w-3.5 h-3.5 text-[#EFD9FF] ${race2State.running ? 'animate-bounce' : ''}`} />
            {race2State.running ? 'Acquiring Lock...' : 'Simulate Race Claim'}
          </button>
          <button
            onClick={() =>
              setRace2State({ running: false, done: false, owner: null, logPriya: 'Idle', logRohan: 'Idle', step: 0 })
            }
            className="px-3.5 py-2.5 rounded-lg border-2 border-[#141716] bg-[#FBFBE9] hover:bg-white transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  </main>
);
