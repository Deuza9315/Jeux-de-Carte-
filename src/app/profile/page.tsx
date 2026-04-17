'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { loadStats, resetStats, EMPTY_STATS, type Stats } from '@/lib/stats';
import { loadConfig, type GameConfig } from '@/lib/config';

function formatDate(iso: string | null): string {
  if (!iso) return 'Jamais';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Jamais';
  }
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="bg-black/30 rounded-lg px-4 py-3 border border-cafe-brass/20">
      <div className="text-[10px] uppercase tracking-wider text-cafe-ivory/50">
        {label}
      </div>
      <div className="text-2xl font-display text-cafe-brass">{value}</div>
      {hint && (
        <div className="text-[10px] text-cafe-ivory/40 mt-0.5">{hint}</div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [cfg, setCfg] = useState<GameConfig | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setStats(loadStats());
    setCfg(loadConfig());
    setMounted(true);
  }, []);

  const handleReset = () => {
    if (confirm('Effacer toutes les stats ? Cette action est définitive.')) {
      resetStats();
      setStats(EMPTY_STATS);
    }
  };

  const winRate =
    stats.roundsPlayed > 0
      ? Math.round((stats.roundsWon / stats.roundsPlayed) * 100)
      : 0;
  const avgPenalty =
    stats.roundsPlayed > 0
      ? Math.round(stats.totalPenalty / stats.roundsPlayed)
      : 0;

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center">
          <Link
            href="/"
            className="text-cafe-ivory/50 text-xs uppercase tracking-wider hover:text-cafe-brass"
          >
            ← Retour
          </Link>
          <h1 className="font-display text-5xl text-cafe-brass mt-2">
            Mon profil
          </h1>
          <p className="text-cafe-ivory/70 mt-2 italic">
            {mounted && cfg ? cfg.playerName : 'Chargement...'}
          </p>
        </div>

        <div className="felt-surface rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-xl text-cafe-brass mb-3">
              Performance
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Stat label="Manches jouées" value={stats.roundsPlayed} />
              <Stat
                label="Taux de victoire"
                value={`${winRate}%`}
                hint={`${stats.roundsWon} gagnées`}
              />
              <Stat
                label="Pénalité moyenne"
                value={avgPenalty}
                hint="pts / manche"
              />
              <Stat
                label="Total accumulé"
                value={stats.totalPenalty}
                hint="pts perdus"
              />
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl text-cafe-brass mb-3">
              Records
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Stat
                label="Meilleur résultat"
                value={stats.bestRoundPenalty ?? '—'}
                hint="plus faible pénalité"
              />
              <Stat
                label="Pire résultat"
                value={stats.worstRoundPenalty ?? '—'}
                hint="plus forte pénalité"
              />
              <Stat
                label="Rami secs réussis"
                value={stats.ramiSecWins}
                hint="×2 infligés"
              />
              <Stat
                label="Rami secs subis"
                value={stats.ramiSecLosses}
                hint="×2 encaissés"
              />
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl text-cafe-brass mb-3">
              Parties complètes
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <Stat label="Jouées" value={stats.gamesPlayed} />
              <Stat
                label="Perdues"
                value={stats.gamesLost}
                hint="seuil atteint"
              />
              <Stat
                label="Dernière partie"
                value={formatDate(stats.lastPlayedAt)}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-center pt-2">
          <Link href="/play" className="btn-brass">
            Jouer maintenant
          </Link>
          <button
            onClick={handleReset}
            disabled={!mounted || stats.roundsPlayed === 0}
            className="px-5 py-2 rounded-lg border border-cafe-ember/40 text-cafe-ember hover:bg-cafe-ember/10 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Effacer les stats
          </button>
        </div>
      </div>
    </main>
  );
}
