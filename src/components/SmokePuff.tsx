'use client';

import { useEffect, useState } from 'react';

export interface SmokePuffProps {
  x: number;
  y: number;
  onDone: () => void;
}

export function SmokePuff({ x, y, onDone }: SmokePuffProps) {
  const [drift] = useState(() => (Math.random() - 0.5) * 40);

  useEffect(() => {
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className="pointer-events-none fixed z-[100] animate-smoke-rise"
      style={{
        left: x,
        top: y,
        transform: `translate(${drift}px, 0)`,
      }}
    >
      <svg width="80" height="80" viewBox="0 0 80 80">
        <defs>
          <radialGradient id="smokeg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(240,240,240,0.55)" />
            <stop offset="60%" stopColor="rgba(200,200,200,0.25)" />
            <stop offset="100%" stopColor="rgba(200,200,200,0)" />
          </radialGradient>
        </defs>
        <circle cx="40" cy="40" r="32" fill="url(#smokeg)" />
        <circle cx="28" cy="34" r="18" fill="url(#smokeg)" />
        <circle cx="50" cy="46" r="22" fill="url(#smokeg)" />
      </svg>
    </div>
  );
}

export function SmokeLayer({
  puffs,
  onRelease,
}: {
  puffs: Array<{ id: string; x: number; y: number }>;
  onRelease: (id: string) => void;
}) {
  return (
    <>
      {puffs.map((p) => (
        <SmokePuff key={p.id} x={p.x} y={p.y} onDone={() => onRelease(p.id)} />
      ))}
    </>
  );
}
