import { useEffect, useState } from 'react';
import { MailOpen, Send, Snowflake, X } from 'lucide-react';
import type { EnvelopeCardData } from '../types';
import { WashiTape } from './TactileZine';

interface EnvelopeCardModalProps {
  card: EnvelopeCardData | null;
  onClose: () => void;
  onAction: (card: EnvelopeCardData) => void;
}

export const EnvelopeCardModal = ({ card, onClose, onAction }: EnvelopeCardModalProps) => {
  const [flapOpen, setFlapOpen] = useState(false);
  const [letterOut, setLetterOut] = useState(false);

  useEffect(() => {
    if (!card) return;
    setFlapOpen(false);
    setLetterOut(false);
    const t1 = setTimeout(() => setFlapOpen(true), 120);
    const t2 = setTimeout(() => setLetterOut(true), 420);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [card]);

  if (!card) return null;

  const handleResealReplay = () => {
    setLetterOut(false);
    setTimeout(() => setFlapOpen(false), 260);
    setTimeout(() => setFlapOpen(true), 780);
    setTimeout(() => setLetterOut(true), 1080);
  };

  const envelopeColor = card.envelopeBg || '#E9DFC8';
  const pocketColor = card.pocketBg || '#DFD3B8';
  const letterColor = card.letterBg || '#FBFBE9';

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg pt-28 pb-6 envelope-scene"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Floating Controls */}
        <div className="absolute top-2 right-0 flex items-center gap-2 z-40">
          <button
            onClick={handleResealReplay}
            className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#F5F6F2] text-xs font-mono-kicker border border-white/20 flex items-center gap-1.5 backdrop-blur-md transition-all"
          >
            <MailOpen className="w-3.5 h-3.5 text-[#68D89B]" />
            Replay Seal
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-[#FBFBE9] text-[#141716] border-2 border-[#141716] hover:scale-105 transition-transform"
            aria-label="Close envelope"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3D ENVELOPE CONTAINER */}
        <div className="relative w-full min-h-[340px] sm:min-h-[370px] rounded-b-2xl shadow-[0_28px_70px_rgba(0,0,0,0.65)]">
          {/* 1. Envelope Inner Back Wall */}
          <div
            className="absolute inset-0 rounded-2xl border-2 border-[#141716]"
            style={{ backgroundColor: envelopeColor }}
          />

          {/* 2. Top Triangular Hinged Flap (3D RotateX) */}
          <div
            className="absolute inset-x-0 top-0 h-44 origin-top transition-transform duration-500 ease-out pointer-events-none"
            style={{
              transform: flapOpen ? 'rotateX(172deg)' : 'rotateX(0deg)',
              zIndex: flapOpen ? 10 : 35,
              transformStyle: 'preserve-3d',
            }}
          >
            <svg viewBox="0 0 500 180" preserveAspectRatio="none" className="w-full h-full drop-shadow-md">
              <polygon
                points="0,0 500,0 250,165"
                fill={flapOpen ? '#D6C8A9' : pocketColor}
                stroke="#141716"
                strokeWidth="3"
              />
            </svg>
            {/* Wax Seal Stamp on Flap */}
            {!flapOpen && (
              <div className="absolute left-1/2 bottom-2 -translate-x-1/2 w-14 h-14 rounded-full bg-[#0A4D41] border-2 border-[#141716] flex flex-col items-center justify-center text-[#68D89B] shadow-lg">
                <Snowflake className="w-5 h-5" />
                <span className="font-mono text-[8px] font-bold">SEALED</span>
              </div>
            )}
          </div>

          {/* 3. Sliding Letter Card Emerging Up & Out */}
          <div
            className="relative mx-3 sm:mx-5 rounded-xl border-2 border-[#141716] p-5 sm:p-6 text-[#141716] shadow-[0_14px_32px_rgba(0,0,0,0.28)] transition-all duration-700 paper-grain"
            style={{
              backgroundColor: letterColor,
              zIndex: letterOut ? 32 : 15,
              transform: letterOut
                ? 'translateY(-86px) scale(1.02)'
                : 'translateY(32px) scale(0.92)',
              opacity: letterOut ? 1 : 0.85,
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <WashiTape color={card.tape || 'rgba(104, 216, 155, 0.85)'} className="-mt-8 mb-3" />

            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A] uppercase">
                  {card.kicker || 'DISPATCH LETTER'}
                </div>
                <h3 className="font-display font-bold text-2xl sm:text-3xl uppercase leading-tight mt-0.5">
                  {card.title}
                </h3>
                {card.subtitle && (
                  <div className="font-hand text-2xl text-[#0A584A] leading-none mt-1">
                    {card.subtitle}
                  </div>
                )}
              </div>
              {card.badge && (
                <span className="px-2.5 py-1 rounded-full bg-[#141716] text-[#68D89B] font-mono text-[10px] font-bold shrink-0">
                  {card.badge}
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#141716]/85 leading-relaxed mb-4">
              {card.description}
            </p>

            {/* Live Metrics Inside Letter */}
            {card.stats && card.stats.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mb-5">
                {card.stats.map((st, idx) => (
                  <div key={idx} className="bg-white/80 border border-[#141716]/25 rounded-lg p-2.5 text-center">
                    <div className="font-display font-bold text-lg text-[#141716] leading-none">{st.value}</div>
                    <div className="font-mono-kicker text-[8px] text-[#0A584A] mt-1">{st.label}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t-2 border-dashed border-[#141716]/20">
              {card.actionLabel && (
                <button
                  onClick={() => onAction(card)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider hover:bg-[#0A4D41] transition-colors flex items-center justify-center gap-2 shadow-[0_3px_0_#0A4D41]"
                >
                  <Send className="w-3.5 h-3.5 text-[#68D89B]" />
                  {card.actionLabel}
                </button>
              )}
              <button
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-white border-2 border-[#141716] text-[#141716] font-bold text-xs hover:bg-black/5 transition-colors"
              >
                Seal Envelope
              </button>
            </div>
          </div>

          {/* 4. Front Envelope Pocket (Overlaps bottom edge of letter for true pocket depth) */}
          <div className="absolute inset-x-0 bottom-0 h-44 pointer-events-none z-35 rounded-b-2xl overflow-hidden">
            <svg viewBox="0 0 500 180" preserveAspectRatio="none" className="w-full h-full">
              <polygon points="0,180 0,20 250,118" fill={pocketColor} stroke="#141716" strokeWidth="2.5" />
              <polygon points="500,180 500,20 250,118" fill={pocketColor} stroke="#141716" strokeWidth="2.5" />
              <polygon points="0,180 500,180 250,86" fill={envelopeColor} stroke="#141716" strokeWidth="2.5" />
            </svg>
            <div className="absolute bottom-3 inset-x-0 text-center">
              <span className="font-mono-kicker text-[9px] font-bold text-[#141716]/75 bg-[#FBFBE9]/85 px-3 py-1 rounded-full border border-[#141716]/30">
                BLANKET RUN // VERIFIED DISPATCH ENVELOPE
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
