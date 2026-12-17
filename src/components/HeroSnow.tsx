import { useEffect, useRef, useState } from 'react';

interface SnowflakeSpec {
  id: number;
  left: string;
  dur: string;
  delay: string;
  size: number;
  color: string;
}

const SNOWFLAKES: SnowflakeSpec[] = Array.from({ length: 48 }, (_, i) => {
  const leftVal = ((i * 23 + 7) % 96) + 2;
  const durVal = 5.5 + ((i * 1.7) % 7.5);
  const delayVal = -((i * 1.3) % 10);
  const sizeVal = 3 + (i % 3) * 1.5; // Smaller crisp pixel squares: 3px, 4.5px, 6px
  const colors = ['#FFFFFF', '#E8F6FF', '#D6ECFF', '#FBFBE9'];
  return {
    id: i,
    left: `${leftVal}%`,
    dur: `${durVal.toFixed(1)}s`,
    delay: `${delayVal.toFixed(1)}s`,
    size: sizeVal,
    color: colors[i % colors.length],
  };
});

export const HeroSnowFall = () => {
  const [clearedFlakes, setClearedFlakes] = useState<Record<number, boolean>>({});

  const handleBrushFlake = (id: number) => {
    setClearedFlakes((prev) => ({ ...prev, [id]: true }));
    setTimeout(() => {
      setClearedFlakes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 4500);
  };

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20" aria-hidden="true">
      {SNOWFLAKES.map((flake) => {
        const isCleared = !!clearedFlakes[flake.id];
        return (
          <div
            key={flake.id}
            onMouseEnter={() => handleBrushFlake(flake.id)}
            className="snow-dot absolute top-0 pointer-events-auto cursor-crosshair p-1.5 -m-1.5"
            style={{
              left: flake.left,
              animationDuration: flake.dur,
              animationDelay: flake.delay,
            }}
          >
            <span
              className="block rounded-none transition-all duration-200"
              style={{
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                backgroundColor: flake.color,
                boxShadow: 'inset -1px -1px 0 rgba(155, 200, 230, 0.75), 0 0 0 1px rgba(14, 17, 16, 0.35)',
                opacity: isCleared ? 0 : 0.92,
                transform: isCleared ? 'scale(0)' : 'scale(1)',
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

// Target Minecraft snow layer heights (0..3) sized to sit neatly over "WARMTH"
const TARGET_LAYERS = [
  1, 2, 2, 3, 2, 1, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 2, 3, 2, 1, 1, 2, 3, 2, 1, 2, 2, 1, 0, 1, 2, 2, 1,
];

interface TextSnowDriftProps {
  className?: string;
}

export const TextSnowDrift = ({ className = '' }: TextSnowDriftProps) => {
  // Start with full target layers, or gradually build up; each column can be cleared on hover
  // and will regrow little by little (1 layer at a time) after a cooldown!
  const [layers, setLayers] = useState<number[]>(() => [...TARGET_LAYERS]);
  const cooldownUntilRef = useRef<number[]>(TARGET_LAYERS.map(() => 0));

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setLayers((prev) => {
        let changed = false;
        const next = prev.map((val, idx) => {
          const target = TARGET_LAYERS[idx];
          if (val < target && now >= cooldownUntilRef.current[idx]) {
            changed = true;
            return val + 1; // Accumulate 1 pixel layer at a time
          }
          return val;
        });
        return changed ? next : prev;
      });
    }, 950);

    return () => clearInterval(interval);
  }, []);

  const breakSnowColumn = (idx: number) => {
    // Wait 2.6s–3.4s before starting to re-accumulate little by little
    cooldownUntilRef.current[idx] = Date.now() + 2600 + (idx % 4) * 220;
    setLayers((prev) => {
      if (prev[idx] === 0) return prev;
      const next = [...prev];
      next[idx] = 0;
      return next;
    });
  };

  return (
    <div
      className={`pointer-events-none select-none flex items-end gap-0 h-[11px] overflow-visible z-30 ${className}`}
      aria-hidden="true"
    >
      {TARGET_LAYERS.map((target, idx) => {
        if (target === 0) {
          return <div key={idx} className="w-1.5 sm:w-2 h-1 shrink-0" />;
        }

        const currentLayer = layers[idx];
        const heightPx = currentLayer * 3; // Smaller, finer pixel layers: 0px, 3px, 6px, 9px

        return (
          <div
            key={idx}
            onMouseEnter={() => breakSnowColumn(idx)}
            style={{ height: '12px' }}
            className="pointer-events-auto cursor-pointer w-1.5 sm:w-2 shrink-0 flex items-end"
          >
            <div
              className="w-full rounded-none transition-all duration-300"
              style={{
                height: `${heightPx}px`,
                opacity: currentLayer === 0 ? 0 : 1,
                background:
                  'linear-gradient(to bottom, #FFFFFF 0px, #FFFFFF 2px, #E6F4FC 2px, #E6F4FC calc(100% - 1px), #B9D9EC calc(100% - 1px))',
                boxShadow:
                  currentLayer > 0
                    ? 'inset -1px 0 0 rgba(185, 217, 236, 0.7), 0 1px 0 rgba(14, 17, 16, 0.45)'
                    : 'none',
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

/* Pixel-Art Minecraft Christmas Santa Cap */
export const MinecraftChristmasCap = ({ className = '' }: { className?: string }) => (
  <svg
    viewBox="0 0 16 14"
    className={`w-12 h-11 sm:w-14 sm:h-12 drop-shadow-[0_4px_0_rgba(14,17,16,0.75)] select-none pointer-events-none ${className}`}
    style={{ shapeRendering: 'crispEdges' }}
    aria-hidden="true"
  >
    {/* Pom-pom (White pixel cluster) */}
    <rect x="12" y="1" width="3" height="3" fill="#FFFFFF" />
    <rect x="13" y="2" width="2" height="2" fill="#DCEEF8" />
    {/* Red Cap Body */}
    <rect x="6" y="2" width="6" height="2" fill="#E53935" />
    <rect x="4" y="4" width="7" height="2" fill="#E53935" />
    <rect x="3" y="6" width="8" height="2" fill="#C62828" />
    <rect x="2" y="8" width="9" height="2" fill="#B71C1C" />
    {/* Highlight pixels */}
    <rect x="5" y="4" width="2" height="2" fill="#FF6F60" />
    <rect x="4" y="6" width="2" height="1" fill="#EF5350" />
    {/* Fluffy White Pixel Trim */}
    <rect x="1" y="10" width="11" height="3" fill="#FFFFFF" />
    <rect x="1" y="12" width="11" height="1" fill="#CFE6F5" />
    <rect x="2" y="10" width="2" height="1" fill="#E8F5FC" />
  </svg>
);

/* Pixel-Art Minecraft Candy-Cane / Christmas Stick */
export const MinecraftChristmasStick = ({ className = '' }: { className?: string }) => (
  <svg
    viewBox="0 0 12 20"
    className={`w-8 h-14 sm:w-10 sm:h-16 drop-shadow-[0_4px_0_rgba(14,17,16,0.75)] select-none pointer-events-none ${className}`}
    style={{ shapeRendering: 'crispEdges' }}
    aria-hidden="true"
  >
    {/* Candy-Cane Hook Top */}
    <rect x="3" y="1" width="5" height="2" fill="#FFFFFF" />
    <rect x="5" y="1" width="2" height="2" fill="#E53935" />
    <rect x="2" y="3" width="2" height="2" fill="#E53935" />
    <rect x="7" y="3" width="2" height="2" fill="#FFFFFF" />
    <rect x="2" y="5" width="2" height="2" fill="#FFFFFF" />
    {/* Vertical Striped Stick */}
    <rect x="7" y="5" width="2" height="2" fill="#E53935" />
    <rect x="7" y="7" width="2" height="2" fill="#FFFFFF" />
    <rect x="7" y="9" width="2" height="2" fill="#E53935" />
    <rect x="7" y="11" width="2" height="2" fill="#FFFFFF" />
    <rect x="7" y="13" width="2" height="2" fill="#E53935" />
    <rect x="7" y="15" width="2" height="2" fill="#FFFFFF" />
    <rect x="7" y="17" width="2" height="2" fill="#C62828" />
    {/* Festive Green Holly Pixel Accent */}
    <rect x="5" y="9" width="2" height="2" fill="#68D89B" />
    <rect x="9" y="10" width="2" height="2" fill="#68D89B" />
  </svg>
);
