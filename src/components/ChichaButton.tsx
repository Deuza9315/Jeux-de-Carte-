'use client';

import { useState } from 'react';
import { useSound } from './SoundProvider';
import { SmokeLayer } from './SmokePuff';

export function ChichaButton() {
  const sound = useSound();
  const [puffs, setPuffs] = useState<Array<{ id: string; x: number; y: number }>>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    sound.play('chicha');
    const rect = e.currentTarget.getBoundingClientRect();
    const id = crypto.randomUUID();
    setPuffs((p) => [
      ...p,
      { id, x: rect.left + rect.width / 2 - 40, y: rect.top - 20 },
    ]);
  };

  const release = (id: string) =>
    setPuffs((p) => p.filter((x) => x.id !== id));

  return (
    <>
      <button
        onClick={handleClick}
        aria-label="Tirer sur la chicha"
        className="relative w-9 h-9 md:w-14 md:h-14 rounded-full bg-gradient-to-br from-cafe-brass to-cafe-brassDark border-2 border-cafe-brass shadow-[0_6px_16px_rgba(0,0,0,0.6)] hover:scale-110 active:scale-95 transition flex items-center justify-center"
      >
        <span className="text-base md:text-2xl">💨</span>
      </button>
      <SmokeLayer puffs={puffs} onRelease={release} />
    </>
  );
}
