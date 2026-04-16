'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type SoundLayer = 'music' | 'ambient' | 'action';

export type SfxName =
  | 'cardFlip'
  | 'cardDraw'
  | 'cardDiscard'
  | 'chicha'
  | 'lighter'
  | 'forbidden'
  | 'win'
  | 'lose';

const SFX_LAYER: Record<SfxName, SoundLayer> = {
  cardFlip: 'action',
  cardDraw: 'action',
  cardDiscard: 'action',
  chicha: 'action',
  lighter: 'action',
  forbidden: 'action',
  win: 'action',
  lose: 'action',
};

const SILENT_WAV =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

const SFX_SRC: Record<SfxName, string> = {
  cardFlip: '/sounds/cardFlip.mp3',
  cardDraw: '/sounds/cardDraw.mp3',
  cardDiscard: '/sounds/cardDiscard.mp3',
  chicha: '/sounds/chicha.mp3',
  lighter: '/sounds/lighter.mp3',
  forbidden: '/sounds/forbidden.mp3',
  win: '/sounds/win.mp3',
  lose: '/sounds/lose.mp3',
};

const MUSIC_SRC = SILENT_WAV;
const AMBIENT_SRC = SILENT_WAV;

export interface SoundState {
  music: boolean;
  ambient: boolean;
  action: boolean;
}

interface SoundApi extends SoundState {
  toggle: (layer: SoundLayer) => void;
  play: (name: SfxName) => void;
}

const SoundCtx = createContext<SoundApi | null>(null);

function makeAudio(src: string, loop: boolean, volume: number): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  const a = new Audio();
  a.src = src;
  a.loop = loop;
  a.volume = volume;
  a.preload = 'none';
  a.addEventListener('error', () => {
    /* silently ignore missing audio file */
  });
  return a;
}

import { loadAudioSettings, DEFAULT_AUDIO } from '@/lib/audioSettings';

export function SoundProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SoundState>({
    music: false,
    ambient: false,
    action: true,
  });
  const volumesRef = useRef(DEFAULT_AUDIO);

  const musicRef = useRef<HTMLAudioElement | null>(null);
  const ambientRef = useRef<HTMLAudioElement | null>(null);
  const sfxCache = useRef<Map<SfxName, HTMLAudioElement>>(new Map());

  useEffect(() => {
    volumesRef.current = loadAudioSettings();
    return () => {
      musicRef.current?.pause();
      ambientRef.current?.pause();
      sfxCache.current.forEach((a) => a.pause());
      sfxCache.current.clear();
    };
  }, []);

  useEffect(() => {
    if (state.music) {
      if (!musicRef.current) {
        musicRef.current = makeAudio(MUSIC_SRC, true, volumesRef.current.music);
      } else {
        musicRef.current.volume = volumesRef.current.music;
      }
      musicRef.current?.play().catch(() => {});
    } else {
      musicRef.current?.pause();
    }
  }, [state.music]);

  useEffect(() => {
    if (state.ambient) {
      if (!ambientRef.current) {
        ambientRef.current = makeAudio(
          AMBIENT_SRC,
          true,
          volumesRef.current.ambient,
        );
      } else {
        ambientRef.current.volume = volumesRef.current.ambient;
      }
      ambientRef.current?.play().catch(() => {});
    } else {
      ambientRef.current?.pause();
    }
  }, [state.ambient]);

  const toggle = useCallback((layer: SoundLayer) => {
    setState((s) => ({ ...s, [layer]: !s[layer] }));
  }, []);

  const play = useCallback(
    (name: SfxName) => {
      const layer = SFX_LAYER[name];
      if (!state[layer]) return;
      let audio = sfxCache.current.get(name);
      if (!audio) {
        const created = makeAudio(SFX_SRC[name], false, volumesRef.current.sfx);
        if (!created) return;
        sfxCache.current.set(name, created);
        audio = created;
      } else {
        audio.volume = volumesRef.current.sfx;
      }
      audio.currentTime = 0;
      audio.play().catch(() => {});
    },
    [state],
  );

  const api = useMemo<SoundApi>(
    () => ({ ...state, toggle, play }),
    [state, toggle, play],
  );

  return <SoundCtx.Provider value={api}>{children}</SoundCtx.Provider>;
}

export function useSound(): SoundApi {
  const ctx = useContext(SoundCtx);
  if (!ctx) {
    return {
      music: false,
      ambient: false,
      action: false,
      toggle: () => {},
      play: () => {},
    };
  }
  return ctx;
}

export function SoundToggles() {
  const s = useSound();
  const Btn = ({
    layer,
    label,
    icon,
  }: {
    layer: SoundLayer;
    label: string;
    icon: string;
  }) => (
    <button
      onClick={() => s.toggle(layer)}
      aria-label={`${label} ${s[layer] ? 'activé' : 'désactivé'}`}
      title={label}
      className={[
        'w-9 h-9 md:w-auto md:h-auto md:px-3 md:py-1.5 rounded-md text-xs font-semibold border transition flex items-center justify-center',
        s[layer]
          ? 'bg-cafe-brass text-cafe-bg border-cafe-brass'
          : 'bg-transparent text-cafe-ivory/70 border-cafe-ivory/30 hover:border-cafe-brass/60',
      ].join(' ')}
    >
      <span className="md:hidden text-base">{icon}</span>
      <span className="hidden md:inline">
        {label} {s[layer] ? 'ON' : 'OFF'}
      </span>
    </button>
  );
  return (
    <div className="flex gap-1.5 md:gap-2">
      <Btn layer="music" label="Musique" icon="🎵" />
      <Btn layer="ambient" label="Café" icon="☕" />
      <Btn layer="action" label="SFX" icon="🔊" />
    </div>
  );
}
