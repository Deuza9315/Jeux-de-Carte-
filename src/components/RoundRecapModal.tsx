'use client';

import type { RoundRecap } from '@/lib/game';

export interface RoundRecapModalProps {
  recap: RoundRecap | null;
  maxScore: number;
  onNextRound: () => void;
  onClose: () => void;
}

export function RoundRecapModal({
  recap,
  maxScore,
  onNextRound,
  onClose,
}: RoundRecapModalProps) {
  if (!recap) return null;

  const ordered = [...recap.players].sort(
    (a, b) => a.totalScore - b.totalScore,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="felt-surface rounded-2xl p-8 max-w-lg w-[92%] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-display text-4xl text-cafe-brass text-center mb-2">
          Fin de manche {recap.round}
        </h2>
        {recap.ramiSec && (
          <div className="text-center mb-4">
            <span className="inline-block px-4 py-1.5 rounded-full bg-cafe-ember/90 text-white font-bold text-sm uppercase tracking-wider shadow-lg">
              Rami sec ×{recap.multiplier}
            </span>
          </div>
        )}
        <div className="text-cafe-ivory/80 text-center mb-6 text-sm">
          Objectif: ne pas atteindre {maxScore} points
        </div>

        <div className="space-y-3">
          {ordered.map((p, i) => {
            const pct = Math.min(100, (p.totalScore / maxScore) * 100);
            const danger = p.totalScore >= maxScore;
            const close = p.totalScore >= maxScore - 100 && !danger;
            return (
              <div
                key={p.id}
                className="bg-black/30 rounded-lg p-3 border border-cafe-brass/20"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-cafe-ivory flex items-center gap-2">
                    <span className="text-cafe-brass">#{i + 1}</span>
                    {p.name}
                    {p.isWinner && (
                      <span className="text-xs px-2 py-0.5 rounded bg-cafe-felt/80 text-cafe-brass border border-cafe-brass/40">
                        Gagnant
                      </span>
                    )}
                  </span>
                  <span className="text-cafe-ivory/70 text-sm">
                    {p.isWinner ? '+0' : `+${p.scoreInHand}`} →{' '}
                    <span
                      className={
                        danger
                          ? 'text-cafe-ember font-bold'
                          : close
                            ? 'text-orange-300'
                            : 'text-cafe-ivory'
                      }
                    >
                      {p.totalScore}
                    </span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className={[
                      'h-full transition-all duration-500 rounded-full',
                      danger
                        ? 'bg-cafe-ember'
                        : close
                          ? 'bg-orange-400'
                          : 'bg-cafe-brass',
                    ].join(' ')}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex gap-3 justify-center mt-6">
          <button className="btn-brass" onClick={onNextRound}>
            Manche suivante
          </button>
          <button
            className="px-5 py-2 rounded-lg border border-cafe-ivory/30 text-cafe-ivory/80 hover:border-cafe-brass/60"
            onClick={onClose}
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
