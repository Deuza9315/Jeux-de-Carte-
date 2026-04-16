import Link from 'next/link';

interface MenuEntry {
  label: string;
  href: string;
  primary?: boolean;
}

const ENTRIES: MenuEntry[] = [
  { label: 'Jouer Maintenant', href: '/play', primary: true },
  { label: 'Multijoueur', href: '/play' },
  { label: 'Règles du Café', href: '/rules' },
  { label: 'Ambiance & Sons', href: '/settings' },
  { label: 'Mon Profil', href: '/profile' },
];

function HashDivider() {
  return (
    <div className="flex items-center justify-center gap-[6px] text-cafe-brass/70 text-xs select-none">
      {Array.from({ length: 18 }).map((_, i) => (
        <span key={i}>|</span>
      ))}
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm space-y-5">
        <div className="relative rounded-2xl border-2 border-cafe-brass/70 shadow-[0_12px_40px_rgba(0,0,0,0.7),0_2px_8px_rgba(0,0,0,0.5)] overflow-hidden">
          <div
            className="py-8 px-6 text-center"
            style={{
              background:
                'linear-gradient(135deg, #f0cf72 0%, #e6c06a 25%, #c89b4a 55%, #8a6a2e 100%)',
            }}
          >
            <h1 className="font-display text-4xl md:text-5xl font-bold text-cafe-bg tracking-[0.12em] drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]">
              RAMI TUNISIEN
            </h1>
            <div className="mt-2 text-cafe-bg/85 text-sm font-display font-bold tracking-[0.18em]">
              — 71 HARD —
            </div>
            <div
              className="mt-3 text-cafe-bg/75 text-lg"
              dir="rtl"
              lang="ar"
              style={{ fontFamily: '"Cormorant Garamond", serif' }}
            >
              رامي تونسي
            </div>
          </div>
        </div>

        <HashDivider />

        <nav className="space-y-3">
          {ENTRIES.map((entry) => (
            <Link
              key={entry.label}
              href={entry.href}
              className={[
                'block w-full rounded-xl text-center py-3.5 font-display text-lg',
                'border-2 transition-all duration-150',
                'shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,240,200,0.15)]',
                'hover:scale-[1.02] active:scale-[0.98]',
                entry.primary
                  ? 'border-cafe-brass/70 text-cafe-ivory bg-gradient-to-b from-[#17624a] via-cafe-felt to-cafe-feltDark hover:from-[#1b7558] hover:via-[#15664e]'
                  : 'border-cafe-brass/30 text-cafe-ivory/90 bg-gradient-to-b from-cafe-wood to-[#2a180d] hover:border-cafe-brass/60',
              ].join(' ')}
            >
              {entry.label}
            </Link>
          ))}
        </nav>

        <HashDivider />

        <div
          className="rounded-lg py-2.5 px-4 text-center text-[11px] text-cafe-ivory/70 italic border border-cafe-brass/25 shadow-inner"
          style={{
            background:
              'linear-gradient(90deg, #2a3f5f 0%, #5c4418 50%, #8a3a1f 100%)',
          }}
        >
          📻 Radio Tunis Chaîne Internationale
        </div>
      </div>
    </main>
  );
}
