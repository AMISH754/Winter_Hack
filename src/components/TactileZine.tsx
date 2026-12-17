import { Scissors } from 'lucide-react';

interface TornEdgeProps {
  color?: string;
  flip?: boolean;
  className?: string;
}

export const TornEdge = ({ color = '#FBFBE9', flip = false, className = '' }: TornEdgeProps) => (
  <div
    className={`w-full overflow-hidden leading-none select-none pointer-events-none ${className}`}
    style={{
      transform: flip ? 'rotate(180deg)' : 'none',
      marginTop: flip ? '-1px' : '0',
      marginBottom: flip ? '0' : '-1px',
    }}
    aria-hidden="true"
  >
    <svg viewBox="0 0 1200 32" preserveAspectRatio="none" className="w-full h-5 sm:h-7 block">
      <path
        fill={color}
        d="M0,32 L0,16 L24,16 L24,8 L52,8 L52,18 L76,18 L76,6 L112,6 L112,15 L140,15 L140,10 L176,10 L176,20 L204,20 L204,7 L244,7 L244,16 L278,16 L278,5 L312,5 L312,19 L346,19 L346,9 L384,9 L384,17 L416,17 L416,6 L456,6 L456,14 L490,14 L490,21 L524,21 L524,8 L564,8 L564,16 L598,16 L598,5 L636,5 L636,18 L672,18 L672,9 L708,9 L708,15 L746,15 L746,6 L784,6 L784,20 L822,20 L822,10 L860,10 L860,17 L898,17 L898,5 L936,5 L936,15 L972,15 L972,8 L1012,8 L1012,19 L1048,19 L1048,7 L1088,7 L1088,16 L1124,16 L1124,9 L1162,9 L1162,17 L1200,17 L1200,32 Z"
      />
    </svg>
  </div>
);

interface WashiTapeProps {
  color?: string;
  className?: string;
}

export const WashiTape = ({ color = 'rgba(233, 207, 255, 0.84)', className = '' }: WashiTapeProps) => (
  <div
    className={`w-24 h-5 mx-auto -mt-3 mb-2 shadow-sm pointer-events-none select-none ${className}`}
    style={{
      backgroundColor: color,
      backdropFilter: 'blur(2px)',
      clipPath: 'polygon(2% 0%, 98% 2%, 100% 95%, 96% 100%, 4% 98%, 0% 90%)',
    }}
    aria-hidden="true"
  />
);

interface PaperTearTransitionProps {
  active: boolean;
  themeColor?: string;
  label?: string;
}

export const PaperTearTransition = ({
  active,
  themeColor = '#FBFBE9',
  label = '',
}: PaperTearTransitionProps) => {
  if (!active) return null;

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden" aria-hidden="true">
      {/* Top Half of Torn Paper Sheet */}
      <div
        className="absolute inset-x-0 top-0 h-1/2 flex flex-col justify-end paper-tear-top"
        style={{ backgroundColor: themeColor }}
      >
        <div className="px-6 pb-4 flex items-center justify-between opacity-75">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#0A584A] font-semibold">
            BLANKET RUN // TEARING SHEET
          </span>
          {label && <span className="font-hand text-xl text-[#141716]">{label}</span>}
        </div>
        {/* Jagged Bottom Edge of Top Half */}
        <svg
          viewBox="0 0 1200 36"
          preserveAspectRatio="none"
          className="w-full h-7 -mb-6 drop-shadow-[0_8px_10px_rgba(0,0,0,0.45)]"
        >
          <path
            fill={themeColor}
            d="M0,0 L1200,0 L1200,18 L1165,28 L1130,14 L1090,30 L1050,12 L1005,26 L960,15 L915,32 L875,14 L830,27 L785,12 L740,29 L695,16 L650,31 L605,13 L560,28 L515,15 L470,30 L425,14 L380,27 L335,12 L290,31 L245,16 L200,29 L155,14 L110,27 L65,13 L25,28 L0,16 Z"
          />
        </svg>
      </div>

      {/* Center Perforation Seam & Zipping Spark (Phase 1: 0-180ms) */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex items-center">
        <div className="w-full border-t-2 border-dashed border-[#141716]/40 tear-seam-line" />
        <div className="tear-spark w-10 h-10 rounded-full bg-[#68D89B] blur-[2px] flex items-center justify-center shadow-[0_0_24px_#68D89B]">
          <Scissors className="w-4 h-4 text-[#141716]" />
        </div>
      </div>

      {/* Bottom Half of Torn Paper Sheet */}
      <div
        className="absolute inset-x-0 bottom-0 h-1/2 flex flex-col justify-start paper-tear-bottom"
        style={{ backgroundColor: themeColor }}
      >
        {/* Jagged Top Edge of Bottom Half */}
        <svg
          viewBox="0 0 1200 36"
          preserveAspectRatio="none"
          className="w-full h-7 -mt-6 drop-shadow-[0_-8px_10px_rgba(0,0,0,0.45)]"
        >
          <path
            fill={themeColor}
            d="M0,36 L1200,36 L1200,18 L1165,8 L1130,22 L1090,6 L1050,24 L1005,10 L960,21 L915,4 L875,22 L830,9 L785,24 L740,7 L695,20 L650,5 L605,23 L560,8 L515,21 L470,6 L425,22 L380,9 L335,24 L290,5 L245,20 L200,7 L155,22 L110,9 L65,23 L25,8 L0,20 Z"
          />
        </svg>
      </div>
    </div>
  );
};
