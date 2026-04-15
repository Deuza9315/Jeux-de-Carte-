export interface AudioSettings {
  music: number;
  ambient: number;
  sfx: number;
}

export const DEFAULT_AUDIO: AudioSettings = {
  music: 0.35,
  ambient: 0.45,
  sfx: 0.7,
};

const STORAGE_KEY = 'rami-tunisien.audio.v1';

function clamp(v: unknown): number {
  if (typeof v !== 'number' || Number.isNaN(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

export function loadAudioSettings(): AudioSettings {
  if (typeof window === 'undefined') return DEFAULT_AUDIO;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO;
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      music: clamp(parsed.music ?? DEFAULT_AUDIO.music),
      ambient: clamp(parsed.ambient ?? DEFAULT_AUDIO.ambient),
      sfx: clamp(parsed.sfx ?? DEFAULT_AUDIO.sfx),
    };
  } catch {
    return DEFAULT_AUDIO;
  }
}

export function saveAudioSettings(s: AudioSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}
