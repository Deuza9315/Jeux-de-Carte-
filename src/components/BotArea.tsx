'use client';

import type { Player } from '@/lib/types';

export interface BotAreaProps {
  bot: Player;
  isActive: boolean;
  status: string | null;
  handPoints?: number;
}

function CardBack({ index, total }: { index: number; total: number }) {
  const center = (total - 1) / 2;
  const offset = total > 1 ? (index - center) / center : 0;
  const rotation = offset * -14;
  const lift = Math.abs(offset) * 8;

  return (
    <div
      className="relative w-10 h-14 md:w-12 md:h-16 rounded-md"
      style={{
        transform: `translateY(${lift}px) rotate(${rotation}deg)`,
        marginLeft: index === 0 ? 0 : -18,
        zIndex: index,
      }}
    >
      <div
        className="w-full h-full rounded-md border border-cafe-brass/70 shadow-[0_4px_10px_rgba(0,0,0,0.6)]"
        style={{
          background:
            'repeating-linear-gradient(45deg, #8a6a2e 0 4px, #c89b4a 4px 8px)',
        }}
      />
      <div className="absolute inset-0 flex items-center justify-center text-cafe-bg/60 text-lg font-bold">
        ♠
      </div>
    </div>
  );
}

export function BotArea({ bot, isActive, status, handPoints }: BotAreaProps) {
  const cardCount = bot.hand.length;

  return (
    <div
      className={[
        'flex items-center gap-4 px-4 py-3 rounded-xl transition-colors',
        isActive
          ? 'bg-cafe-ember/10 border border-cafe-ember/40'
          : 'bg-black/20 border border-cafe-brass/20',
      ].join(' ')}
    >
      <div className="flex flex-col items-start gap-1 min-w-[120px]">
        <div className="flex items-center gap-2">
          <div
            className={[
              'w-10 h-10 rounded-full flex items-center justify-center text-xl border-2',
              isActive
                ? 'border-cafe-ember bg-cafe-ember/20 animate-pulse'
                : 'border-cafe-brass/40 bg-black/30',
            ].join(' ')}
          >
            🤖
          </div>
          <div>
            <div className="font-semibold text-cafe-ivory text-sm">
              {bot.name}
            </div>
            <div className="text-[10px] text-cafe-ivory/60">
              {bot.totalScore} pts
              {bot.hasOpened && (
                <span className="ml-1 text-cafe-brass">• ouvert</span>
              )}
            </div>
          </div>
        </div>
        {isActive && status && (
          <div className="text-[11px] text-cafe-ember italic pl-1 max-w-[180px]">
            {status}
          </div>
        )}
      </div>

      <div className="flex items-end flex-1 overflow-hidden">
        {Array.from({ length: cardCount }).map((_, i) => (
          <CardBack key={i} index={i} total={cardCount} />
        ))}
      </div>

      <div className="text-right text-xs text-cafe-ivory/60 min-w-[60px]">
        <div>{cardCount} cartes</div>
        {handPoints !== undefined && <div>~{handPoints} pts</div>}
      </div>
    </div>
  );
}
