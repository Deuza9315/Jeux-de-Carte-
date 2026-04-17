'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  DEFAULT_AUDIO,
  loadAudioSettings,
  saveAudioSettings,
  type AudioSettings,
} from '@/lib/audioSettings';
import { DEFAULT_CONFIG, saveConfig } from '@/lib/config';
import { resetStats } from '@/lib/stats';
import { clearGame } from '@/lib/persistence';

function VolumeSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const pct = Math.round(value * 100);
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-cafe-ivory text-sm font-semibold">{label}</span>
        <span className="text-cafe-brass text-xs font-mono">{pct}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={pct}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-full accent-cafe-brass"
      />
    </div>
  );
}

export default function SettingsPage() {
  const [audio, setAudio] = useState<AudioSettings>(DEFAULT_AUDIO);
  const [mounted, setMounted] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    setAudio(loadAudioSettings());
    setMounted(true);
  }, []);

  const updateVolume = (layer: keyof AudioSettings) => (v: number) => {
    const next = { ...audio, [layer]: v };
    setAudio(next);
    saveAudioSettings(next);
  };

  const flash = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 2000);
  };

  const handleResetStats = () => {
    if (confirm('Effacer toutes les statistiques ?')) {
      resetStats();
      flash('Stats effacées');
    }
  };

  const handleResetConfig = () => {
    if (confirm('Réinitialiser la config de partie par défaut ?')) {
      saveConfig(DEFAULT_CONFIG);
      flash('Config réinitialisée');
    }
  };

  const handleResetAudio = () => {
    setAudio(DEFAULT_AUDIO);
    saveAudioSettings(DEFAULT_AUDIO);
    flash('Audio réinitialisé');
  };

  const handleClearGame = () => {
    if (confirm('Effacer la partie en cours sauvegardée ?')) {
      clearGame();
      flash('Partie effacée');
    }
  };

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <Link
            href="/"
            className="text-cafe-ivory/50 text-xs uppercase tracking-wider hover:text-cafe-brass"
          >
            ← Retour
          </Link>
          <h1 className="font-display text-5xl text-cafe-brass mt-2">
            Paramètres
          </h1>
        </div>

        {msg && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-cafe-wood/95 border border-cafe-brass/60 text-cafe-ivory px-5 py-2 rounded-lg shadow-lg text-sm z-40">
            {msg}
          </div>
        )}

        <section className="felt-surface rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-2xl text-cafe-brass">Audio</h2>
          <div className="space-y-4">
            <VolumeSlider
              label="Musique orientale"
              value={audio.music}
              onChange={updateVolume('music')}
            />
            <VolumeSlider
              label="Ambiance café"
              value={audio.ambient}
              onChange={updateVolume('ambient')}
            />
            <VolumeSlider
              label="Effets sonores"
              value={audio.sfx}
              onChange={updateVolume('sfx')}
            />
          </div>
          <div className="text-[11px] text-cafe-ivory/50 italic">
            Les fichiers audio sont actuellement des placeholders silencieux.
            Dépose tes MP3 dans <code>public/sounds/</code> et mets à jour
            <code className="ml-1">SoundProvider.tsx</code> pour qu'ils soient
            joués.
          </div>
          <button
            onClick={handleResetAudio}
            disabled={!mounted}
            className="text-xs px-3 py-1.5 rounded-md border border-cafe-ivory/30 text-cafe-ivory/70 hover:border-cafe-brass/60 transition"
          >
            Réinitialiser l&apos;audio
          </button>
        </section>

        <section className="felt-surface rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-2xl text-cafe-brass">Données</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <button
              onClick={handleClearGame}
              disabled={!mounted}
              className="px-4 py-3 rounded-lg border border-cafe-ember/40 text-cafe-ember hover:bg-cafe-ember/10 transition text-sm font-semibold"
            >
              Effacer la partie<br />
              <span className="text-[10px] font-normal opacity-70">
                sauvegardée en cours
              </span>
            </button>
            <button
              onClick={handleResetStats}
              disabled={!mounted}
              className="px-4 py-3 rounded-lg border border-cafe-ember/40 text-cafe-ember hover:bg-cafe-ember/10 transition text-sm font-semibold"
            >
              Effacer les stats<br />
              <span className="text-[10px] font-normal opacity-70">
                historique complet
              </span>
            </button>
            <button
              onClick={handleResetConfig}
              disabled={!mounted}
              className="px-4 py-3 rounded-lg border border-cafe-ember/40 text-cafe-ember hover:bg-cafe-ember/10 transition text-sm font-semibold"
            >
              Réinitialiser la config<br />
              <span className="text-[10px] font-normal opacity-70">
                noms, longueur, rami sec
              </span>
            </button>
          </div>
        </section>

        <section className="felt-surface rounded-2xl p-6">
          <h2 className="font-display text-2xl text-cafe-brass mb-2">
            À propos
          </h2>
          <div className="text-cafe-ivory/70 text-sm space-y-1">
            <div>Rami Tunisien — version de salon</div>
            <div className="text-xs text-cafe-ivory/50">
              Next.js 14 · TypeScript · Tailwind CSS
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
