'use client';

import type { Card, Combination } from '@/lib/types';
import { PlayingCard } from './Card';
import { calculatePoints } from '@/lib/points';
import { canExtendCombo } from '@/lib/combinations';

export interface BoardProps {
  combinations: Combination[];
  candidateCard?: Card | null;
  canExtend?: boolean;
  onExtend?: (comboIndex: number) => void;
  onTakeJoker?: (comboIndex: number, jokerCardId: string) => void;
}

function canReclaimJoker(card: Card | null | undefined, joker: Card): boolean {
  if (!card) return false;
  if (card.isJoker) return false;
  if (!joker.isJoker) return false;
  if (joker.representedValue === undefined) return false;
  if (card.value !== joker.representedValue) return false;
  if (joker.representedSuit && card.suit !== joker.representedSuit) return false;
  return true;
}

export function Board({
  combinations,
  candidateCard,
  canExtend,
  onExtend,
  onTakeJoker,
}: BoardProps) {
  if (combinations.length === 0) {
    return (
      <div className="text-cafe-ivory/40 text-xs italic text-center py-6">
        Aucune combinaison posée sur la table
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-4 justify-center items-end py-4">
      {combinations.map((combo, idx) => {
        const extensible =
          canExtend &&
          !!candidateCard &&
          canExtendCombo(candidateCard, combo);
        const comboKey = `${idx}-${combo.cards.length}`;
        return (
          <div
            key={comboKey}
            className="flex flex-col items-center animate-board-pose"
          >
            <div
              className={[
                'flex items-end bg-black/25 rounded-xl px-3 py-3 border shadow-inner',
                extensible
                  ? 'border-cafe-brass ring-2 ring-cafe-brass/50 animate-pulse'
                  : 'border-cafe-brass/30',
              ].join(' ')}
            >
              {combo.cards.map((card, i) => {
                const reclaimable =
                  canExtend &&
                  card.isJoker &&
                  canReclaimJoker(candidateCard, card);
                return (
                  <div key={card.id} className="relative">
                    <PlayingCard
                      card={card}
                      index={i}
                      total={combo.cards.length}
                      fan={false}
                      draggable={false}
                    />
                    {reclaimable && (
                      <button
                        onClick={() => onTakeJoker?.(idx, card.id)}
                        className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-cafe-ember text-white font-bold text-sm shadow-lg hover:scale-110 active:scale-95 transition z-10"
                        aria-label="Reprendre ce joker"
                        title={`Reprendre le joker (${card.representedValue} ${card.representedSuit ?? ''})`}
                      >
                        ↻
                      </button>
                    )}
                  </div>
                );
              })}
              {extensible && (
                <button
                  onClick={() => onExtend?.(idx)}
                  className="ml-3 w-10 h-10 rounded-full bg-cafe-brass text-cafe-bg font-bold text-2xl shadow-lg hover:scale-110 active:scale-95 transition"
                  aria-label="Ajouter la carte à cette combinaison"
                >
                  +
                </button>
              )}
            </div>
            <div className="text-[10px] text-cafe-ivory/60 mt-1 uppercase tracking-wider">
              {combo.type === 'run' ? 'Suite' : 'Set'} •{' '}
              {calculatePoints(combo)} pts
            </div>
          </div>
        );
      })}
    </div>
  );
}
