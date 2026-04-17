'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_BOT_NAMES,
  DEFAULT_CONFIG,
  loadConfig,
  saveConfig,
  type GameConfig,
} from '@/lib/config';
import type { BotDifficulty } from '@/lib/ai';

const DIFFICULTY_LABELS: Record<BotDifficulty, { label: string; hint: string }> = {
  easy: { label: 'Facile', hint: 'Le bot ouvre dès 71 pts' },
  medium: { label: 'Moyen', hint: 'Stratégie Suprématie modérée' },
  hard: { label: 'Difficile', hint: 'Garde ses cartes, frappe fort' },
};

export default function PlayPage() {
  const router = useRouter();
  const [cfg, setCfg] = useState<GameConfig>(DEFAULT_CONFIG);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setCfg(loadConfig());
    setMounted(true);
  }, []);

  const start = () => {
    saveConfig(cfg);
    router.push('/game');
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-12">
      <div className="felt-surface rounded-2xl p-8 max-w-xl w-full space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="text-cafe-ivory/50 text-xs uppercase tracking-wider hover:text-cafe-brass"
          >
            ← Retour
          </Link>
          <h1 className="font-display text-4xl text-cafe-brass mt-2">
            Jouer maintenant
          </h1>
          <p className="text-cafe-ivory/70 text-sm mt-1">
            Installe la table avant de distribuer
          </p>
        </div>

        <div className="space-y-5">
          <div>
            <label className="block text-cafe-ivory/80 text-xs uppercase tracking-wider mb-2">
              Ton nom
            </label>
            <input
              type="text"
              value={cfg.playerName}
              onChange={(e) =>
                setCfg({ ...cfg, playerName: e.target.value.slice(0, 24) })
              }
              className="w-full bg-black/40 border border-cafe-brass/40 rounded-lg px-4 py-2.5 text-cafe-ivory placeholder:text-cafe-ivory/30 focus:outline-none focus:border-cafe-brass transition"
              placeholder="Toi"
            />
          </div>

          <div>
            <label className="block text-cafe-ivory/80 text-xs uppercase tracking-wider mb-2">
              Adversaires
            </label>
            <div className="grid grid-cols-3 gap-3 mb-3">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  onClick={() => {
                    const current = cfg.opponents;
                    if (n > current.length) {
                      const next = [...current];
                      for (let i = current.length; i < n; i += 1) {
                        next.push({
                          name: DEFAULT_BOT_NAMES[i] ?? `Bot ${i + 1}`,
                          isBot: true,
                        });
                      }
                      setCfg({ ...cfg, opponents: next });
                    } else {
                      setCfg({ ...cfg, opponents: current.slice(0, n) });
                    }
                  }}
                  className={[
                    'rounded-lg py-2.5 border-2 font-semibold transition',
                    cfg.opponents.length === n
                      ? 'border-cafe-brass bg-cafe-brass/20 text-cafe-brass'
                      : 'border-cafe-ivory/20 text-cafe-ivory/60 hover:border-cafe-brass/50',
                  ].join(' ')}
                >
                  {n}{' '}
                  adversaire{n > 1 ? 's' : ''}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              {cfg.opponents.map((op, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={op.name}
                    onChange={(e) => {
                      const next = [...cfg.opponents];
                      next[i] = { ...op, name: e.target.value.slice(0, 24) };
                      setCfg({ ...cfg, opponents: next });
                    }}
                    className="flex-1 bg-black/40 border border-cafe-brass/40 rounded-lg px-4 py-2 text-cafe-ivory placeholder:text-cafe-ivory/30 focus:outline-none focus:border-cafe-brass text-sm transition"
                    placeholder={`Adversaire ${i + 1}`}
                  />
                  <div className="flex rounded-lg overflow-hidden border border-cafe-brass/40">
                    <button
                      onClick={() => {
                        const next = [...cfg.opponents];
                        next[i] = { ...op, isBot: true };
                        setCfg({ ...cfg, opponents: next });
                      }}
                      className={[
                        'px-3 py-2 text-xs font-semibold transition',
                        op.isBot
                          ? 'bg-cafe-brass text-cafe-bg'
                          : 'bg-transparent text-cafe-ivory/60 hover:text-cafe-ivory',
                      ].join(' ')}
                    >
                      🤖 Bot
                    </button>
                    <button
                      onClick={() => {
                        const next = [...cfg.opponents];
                        next[i] = { ...op, isBot: false };
                        setCfg({ ...cfg, opponents: next });
                      }}
                      className={[
                        'px-3 py-2 text-xs font-semibold transition border-l border-cafe-brass/40',
                        !op.isBot
                          ? 'bg-cafe-brass text-cafe-bg'
                          : 'bg-transparent text-cafe-ivory/60 hover:text-cafe-ivory',
                      ].join(' ')}
                    >
                      👤 Humain
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="text-[11px] text-cafe-ivory/50 mt-2 italic">
              Mode hotseat : chaque humain passe le device quand vient son tour.
            </div>
          </div>

          <div>
            <label className="block text-cafe-ivory/80 text-xs uppercase tracking-wider mb-2">
              Longueur de partie
            </label>
            <div className="grid grid-cols-2 gap-3">
              {([701, 1001] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setCfg({ ...cfg, maxScore: v })}
                  className={[
                    'rounded-lg py-3 border-2 font-display text-xl transition',
                    cfg.maxScore === v
                      ? 'border-cafe-brass bg-cafe-brass/20 text-cafe-brass'
                      : 'border-cafe-ivory/20 text-cafe-ivory/60 hover:border-cafe-brass/50',
                  ].join(' ')}
                >
                  {v} pts
                </button>
              ))}
            </div>
            <div className="text-[11px] text-cafe-ivory/50 mt-2 italic">
              Le premier à atteindre le seuil perd la tournée.
            </div>
          </div>

          <div>
            <label className="block text-cafe-ivory/80 text-xs uppercase tracking-wider mb-2">
              Difficulté des bots
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(Object.keys(DIFFICULTY_LABELS) as BotDifficulty[]).map((d) => (
                <button
                  key={d}
                  onClick={() => setCfg({ ...cfg, botDifficulty: d })}
                  className={[
                    'rounded-lg py-2.5 border-2 font-semibold text-sm transition text-center',
                    cfg.botDifficulty === d
                      ? 'border-cafe-brass bg-cafe-brass/20 text-cafe-brass'
                      : 'border-cafe-ivory/20 text-cafe-ivory/60 hover:border-cafe-brass/50',
                  ].join(' ')}
                >
                  <div>{DIFFICULTY_LABELS[d].label}</div>
                  <div className="text-[10px] font-normal opacity-70 mt-0.5">
                    {DIFFICULTY_LABELS[d].hint}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center justify-between cursor-pointer select-none">
              <div>
                <div className="text-cafe-ivory text-sm font-semibold">
                  Mode Rami sec
                </div>
                <div className="text-[11px] text-cafe-ivory/50">
                  Gagner d&apos;un coup sans s&apos;être ouvert double la
                  pénalité adverse.
                </div>
              </div>
              <button
                onClick={() =>
                  setCfg({ ...cfg, ramiModeEnabled: !cfg.ramiModeEnabled })
                }
                className={[
                  'relative w-12 h-6 rounded-full transition',
                  cfg.ramiModeEnabled
                    ? 'bg-cafe-brass'
                    : 'bg-cafe-ivory/20',
                ].join(' ')}
                aria-pressed={cfg.ramiModeEnabled}
              >
                <span
                  className={[
                    'absolute top-0.5 w-5 h-5 rounded-full bg-cafe-bg transition-all',
                    cfg.ramiModeEnabled ? 'left-6' : 'left-0.5',
                  ].join(' ')}
                />
              </button>
            </label>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={start}
            disabled={!mounted || cfg.playerName.trim().length === 0}
            className="btn-brass text-lg flex-1 disabled:opacity-50"
          >
            Distribuer
          </button>
          <Link
            href="/rules"
            className="px-5 py-2 rounded-lg border border-cafe-ivory/30 text-cafe-ivory/80 hover:border-cafe-brass/60 flex items-center"
          >
            Règles
          </Link>
        </div>
      </div>
    </main>
  );
}
