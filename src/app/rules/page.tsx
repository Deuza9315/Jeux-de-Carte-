import Link from 'next/link';

interface Section {
  title: string;
  body: string;
  bullets?: string[];
}

const SECTIONS: Section[] = [
  {
    title: 'But du jeu',
    body:
      "Se débarrasser de toutes ses cartes en formant des combinaisons (suites ou ensembles). Une partie se joue en 701 ou 1001 points — le premier joueur à atteindre ou dépasser ce seuil a perdu et paie la tournée.",
  },
  {
    title: 'Matériel',
    body:
      "Deux jeux de 52 cartes + 4 jokers (108 cartes au total). Chaque joueur reçoit 14 cartes, une carte est posée face visible pour amorcer la défausse.",
  },
  {
    title: 'Déroulement d\u2019un tour',
    body:
      "Un tour suit toujours la même séquence :",
    bullets: [
      'Piocher une carte — du paquet ou du haut de la défausse.',
      'Poser ou étendre des combinaisons (facultatif).',
      'Se défausser d\u2019une carte pour terminer le tour.',
    ],
  },
  {
    title: 'Combinaisons',
    body:
      'Trois types sont reconnus :',
    bullets: [
      'Brelan : 3 cartes de même valeur et de couleurs différentes (ex. 7♥ 7♣ 7♠).',
      'Carré : 4 cartes de même valeur, une par couleur.',
      'Suite : 3 cartes consécutives et de même couleur (ex. 4♦ 5♦ 6♦). L\u2019As peut compter bas (A-2-3) ou haut (D-R-A), jamais les deux.',
    ],
  },
  {
    title: 'Ouverture — la règle vicieuse',
    body:
      "Pour poser pour la première fois (\u00ab s\u2019ouvrir \u00bb), un joueur doit réunir trois conditions :",
    bullets: [
      'Au moins une tierce franche (suite de 3+ cartes consécutives sans aucun joker).',
      'Un total cumulé d\u2019au moins 71 points sur l\u2019ensemble de ses combinaisons posées ce tour.',
      'Le seuil augmente si un adversaire s\u2019est déjà ouvert plus haut — il faudra alors dépasser son score.',
    ],
  },
  {
    title: 'Carte interdite à la défausse',
    body:
      "Tu ne peux jamais jeter une carte qui peut immédiatement étendre une combinaison déjà posée sur le tapis — la tienne ou celle d\u2019un adversaire. Le jeu la refusera avec une vibration rouge.",
  },
  {
    title: 'Le joker',
    body:
      "Un joker prend la valeur et la couleur de la carte qu\u2019il remplace dans une combinaison. Un joueur déjà ouvert peut \u00ab reprendre \u00bb un joker posé sur le tapis à condition de fournir exactement la carte représentée. Le joker retourne alors dans sa main.",
  },
  {
    title: 'Rami sec',
    body:
      "Si un joueur gagne la manche d\u2019un seul coup sans s\u2019être ouvert lors des tours précédents, c\u2019est un Rami sec : toutes les pénalités adverses sont doublées. À activer/désactiver dans la config de partie.",
  },
  {
    title: 'Pénalité de fin de manche',
    body:
      'Les perdants comptent les points restants dans leur main :',
    bullets: [
      'As ou joker restant : 10 points chacun.',
      'Figures (V, D, R) et 10 : 10 points.',
      'Cartes 2 à 9 : valeur nominale.',
    ],
  },
];

export default function RulesPage() {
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
            Règles du café
          </h1>
          <p className="text-cafe-ivory/70 mt-2 italic">
            Rami Tunisien — version maison
          </p>
        </div>

        <div className="space-y-5">
          {SECTIONS.map((s) => (
            <section
              key={s.title}
              className="felt-surface rounded-xl p-5 md:p-6"
            >
              <h2 className="font-display text-2xl text-cafe-brass mb-2">
                {s.title}
              </h2>
              <p className="text-cafe-ivory/85 leading-relaxed">{s.body}</p>
              {s.bullets && (
                <ul className="mt-3 space-y-1.5">
                  {s.bullets.map((b, i) => (
                    <li
                      key={i}
                      className="text-cafe-ivory/75 text-sm pl-4 relative before:content-['•'] before:absolute before:left-0 before:text-cafe-brass"
                    >
                      {b}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <div className="flex gap-3 justify-center pt-4">
          <Link href="/play" className="btn-brass text-lg">
            Jouer maintenant
          </Link>
          <Link
            href="/"
            className="px-5 py-2 rounded-lg border border-cafe-ivory/30 text-cafe-ivory/80 hover:border-cafe-brass/60 flex items-center"
          >
            Accueil
          </Link>
        </div>
      </div>
    </main>
  );
}
